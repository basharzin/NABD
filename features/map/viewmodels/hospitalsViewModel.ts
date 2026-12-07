import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { DONORS } from '@/shared/models/data';
import { BloodType, Donor, Hospital } from '@/shared/models/types';
import { canGiveTo } from '@/shared/utils';
import { getHospitalById, getHospitals, HospitalRow, loadHospitalsCache, saveHospitalsCache } from '@/features/map/api';

// A hospital as the screens show it. distance is null when the
// user's location is not known (then the list is sorted by name).
export type HospitalItem = Omit<Hospital, 'distance'> & { distance: number | null };

export type Position = { latitude: number; longitude: number };

// ---------- Plain functions (no React), easy to unit test ----------

// Distance in km between two points (haversine formula), rounded to 0.1 km.
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const km = 2 * R * Math.asin(Math.sqrt(a));
  return Math.round(km * 10) / 10;
}

// Adds the distance from the user to each hospital (null if unknown).
export function addDistances(rows: HospitalRow[], user: Position | null): HospitalItem[] {
  return rows.map((h) => {
    const hasCoords = h.latitude != null && h.longitude != null;
    const distance = user && hasCoords ? distanceKm(user.latitude, user.longitude, h.latitude, h.longitude) : null;
    return { ...h, lowStock: h.lowStock ?? [], distance };
  });
}

export function filterHospitals(list: HospitalItem[], search: string, onlyBloodBanks: boolean): HospitalItem[] {
  const text = search.trim().toLowerCase();
  let result = list.filter((h) => h.name.toLowerCase().includes(text));
  if (onlyBloodBanks) {
    result = result.filter((h) => h.hasBloodBank);
  }
  return result;
}

// Nearest first when distances are known, otherwise by name.
export function sortHospitals(list: HospitalItem[]): HospitalItem[] {
  return [...list].sort((a, b) => {
    if (a.distance !== null && b.distance !== null) return a.distance - b.distance;
    return a.name.localeCompare(b.name);
  });
}

// Returns an error message, or '' when the search text is fine.
const SEARCH_PATTERN = /^[a-zA-Z0-9؀-ۿ\s'.-]*$/; // English or Arabic letters, numbers, spaces
export function validateSearch(search: string): string {
  if (search.trim().length > 40) return 'Search is too long (40 characters max).';
  if (!SEARCH_PATTERN.test(search)) return 'Use only letters, numbers and spaces.';
  return '';
}

export function findDonors(donors: Donor[], bloodType: BloodType | null, maxDistance: number): Donor[] {
  if (!bloodType) return [];
  return donors
    .filter((d) => d.distance <= maxDistance && canGiveTo(d.bloodType, bloodType))
    .sort((a, b) => a.distance - b.distance);
}

// ---------- Hospitals Map screen ----------

export function useHospitalsViewModel() {
  const [rows, setRows] = useState<HospitalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [onlyBloodBanks, setOnlyBloodBanks] = useState(false);

  async function loadHospitals() {
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const data = await getHospitals();
      setRows(data);
      // the saved copy is only a backup, so a failure here is not shown to the user
      saveHospitalsCache(data).catch(() => {});
    } catch (e) {
      await showSavedHospitals();
    } finally {
      setLoading(false);
    }
  }

  // Used when Supabase fails: show the last list saved on the phone.
  async function showSavedHospitals() {
    try {
      const saved = await loadHospitalsCache();
      if (saved.length > 0) {
        setRows(saved);
        setNotice('No connection. Showing the last saved list.');
        return;
      }
    } catch (e) {
      // nothing saved or could not read it: show the error below
    }
    setError('Could not load hospitals. Check your internet and try again.');
  }

  useEffect(() => {
    loadHospitals();
  }, []);

  const searchError = validateSearch(search);
  // location is added in the next step; until then distances are unknown (null)
  const hospitals = searchError ? [] : sortHospitals(filterHospitals(addDistances(rows, null), search, onlyBloodBanks));
  const emptyMessage = search.trim() ? `No hospital matches "${search.trim()}".` : 'No hospitals found.';

  return {
    hospitals,
    loading,
    error,
    notice,
    reload: loadHospitals,
    search,
    setSearch,
    searchError,
    emptyMessage,
    onlyBloodBanks,
    setOnlyBloodBanks,
  };
}

// ---------- Hospital Details screen ----------

export function useHospitalDetailsViewModel(id: string) {
  const [hospital, setHospital] = useState<HospitalItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [directionsError, setDirectionsError] = useState('');

  async function loadHospital() {
    setLoading(true);
    setError('');
    try {
      const row = await getHospitalById(id);
      if (row) {
        setHospital(addDistances([row], null)[0]);
      } else {
        setError('Hospital not found.');
      }
    } catch (e) {
      await showSavedHospital();
    } finally {
      setLoading(false);
    }
  }

  // Used when Supabase fails: look for the hospital in the list saved on the phone.
  async function showSavedHospital() {
    try {
      const saved = await loadHospitalsCache();
      const row = saved.find((h) => h.id === id);
      if (row) {
        setHospital(addDistances([row], null)[0]);
        return;
      }
    } catch (e) {
      // could not read the saved list: show the error below
    }
    setError('Could not load this hospital. Check your internet and try again.');
  }

  useEffect(() => {
    loadHospital();
  }, [id]);

  // Opens Google Maps (app or website) with directions to the hospital.
  async function openDirections() {
    setDirectionsError('');
    if (!hospital || hospital.latitude == null || hospital.longitude == null) {
      setDirectionsError('The location of this hospital is not available.');
      return;
    }
    const url = `https://www.google.com/maps/dir/?api=1&destination=${hospital.latitude},${hospital.longitude}`;
    try {
      await Linking.openURL(url);
    } catch (e) {
      setDirectionsError('Could not open Google Maps on this phone.');
    }
  }

  return { hospital, loading, error, reload: loadHospital, openDirections, directionsError };
}

// ---------- Find Donors screen ----------
// Donors still come from the sample data: there is no donors table,
// and other users' exact locations must not be sent to the phone.

export function useFindDonorsViewModel() {
  const [bloodType, setBloodType] = useState<BloodType | null>(null);
  const [maxDistance, setMaxDistance] = useState(10);

  const bloodTypeError = bloodType ? '' : 'Choose the blood type the patient needs.';
  const donors = findDonors(DONORS, bloodType, maxDistance);

  return { donors, bloodType, setBloodType, bloodTypeError, maxDistance, setMaxDistance };
}
