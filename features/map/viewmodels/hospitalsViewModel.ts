import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import * as Location from 'expo-location';
import { BLOOD_TYPES, DONORS } from '@/shared/models/data';
import { BloodType, Donor, Hospital } from '@/shared/models/types';
import { canGiveTo } from '@/shared/utils';
import { getHospitalById, getHospitals, HospitalRow, loadHospitalsCache, saveHospitalsCache } from '@/features/map/api';

// A hospital as the screens show it. distance is null when the
// user's location is not known (then the list is sorted by name).
export type HospitalItem = Omit<Hospital, 'distance'> & { distance: number | null };

export type Position = { latitude: number; longitude: number };

// ---------- Plain functions (no React), easy to unit test ----------

// ---------- Distance (Haversine formula) ----------

const EARTH_RADIUS_KM = 6371; // Earth's mean radius

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

// A coordinate is valid when it is a real number and inside the map:
// latitude from -90 to 90, longitude from -180 to 180.
export function isValidCoordinate(latitude: number, longitude: number): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

// Straight-line ("as the crow flies") distance in km between two points on Earth.
// Returns null when a coordinate is invalid, so a wrong distance is never shown.
export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number | null {
  if (!isValidCoordinate(lat1, lon1) || !isValidCoordinate(lat2, lon2)) {
    return null;
  }

  const dLat = toRadians(lat2 - lat1); // difference in latitude, in radians
  const dLon = toRadians(lon2 - lon1); // difference in longitude, in radians

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const safeA = Math.min(1, Math.max(0, a));
  const c = 2 * Math.atan2(Math.sqrt(safeA), Math.sqrt(1 - safeA)); // angle between the points, in radians

  return EARTH_RADIUS_KM * c;
}

// Adds the distance from the user to each hospital, rounded to 0.1 km (null if unknown).
export function addDistances(rows: HospitalRow[], user: Position | null): HospitalItem[] {
  return rows.map((h) => {
    const km = user ? calculateDistanceKm(user.latitude, user.longitude, h.latitude, h.longitude) : null;
    const distance = km === null ? null : Math.round(km * 10) / 10;
    return { ...h, lowStock: h.lowStock ?? [], distance };
  });
}

// Makes search text easy to compare: no spaces at the start or end,
// several spaces count as one, and upper/lower case does not matter.
export function normalizeSearch(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

// An empty (or spaces-only) search keeps every hospital.
export function filterHospitals(list: HospitalItem[], search: string, onlyBloodBanks: boolean): HospitalItem[] {
  const text = normalizeSearch(search);
  let result = text === '' ? list : list.filter((h) => normalizeSearch(h.name).includes(text));
  if (onlyBloodBanks) {
    result = result.filter((h) => h.hasBloodBank);
  }
  return result;
}

// Hospitals with a known distance come first, nearest first.
// Hospitals with an unknown distance (null) come after them, sorted by name.
export function sortHospitals(list: HospitalItem[]): HospitalItem[] {
  return [...list].sort((a, b) => {
    if (a.distance !== null && b.distance !== null) return a.distance - b.distance;
    if (a.distance !== null) return -1; // only a is known: a first
    if (b.distance !== null) return 1; // only b is known: b first
    return a.name.localeCompare(b.name); // both unknown: by name
  });
}

// ---------- Map helpers (used by components/HospitalMap.tsx) ----------

// Keeps only the items that can be drawn on a map (valid latitude and longitude).
export function hospitalsWithValidCoordinates<T extends Position>(list: T[]): T[] {
  return list.filter((h) => isValidCoordinate(h.latitude, h.longitude));
}

// The part of the map to show first, so that every point is visible.
// latitudeDelta / longitudeDelta = how many degrees of the map fit on the screen (the zoom).
export function mapRegionFor(points: Position[]) {
  if (points.length === 0) {
    // no points: show Cairo
    return { latitude: 30.0444, longitude: 31.2357, latitudeDelta: 0.3, longitudeDelta: 0.3 };
  }
  const lats = points.map((p) => p.latitude);
  const lons = points.map((p) => p.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  return {
    latitude: (minLat + maxLat) / 2, // centre of all the points
    longitude: (minLon + maxLon) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.4, 0.02), // 1.4 = a little margin; 0.02 = not too zoomed in
    longitudeDelta: Math.max((maxLon - minLon) * 1.4, 0.02),
  };
}

// ---------- Device location (expo-location) ----------

// What we know about the user's location, shown to the user as a message.
//   loading   : asking for permission / finding the position
//   ready     : we have the position, distances are shown
//   denied    : the user said no to location permission
//   unknown   : the permission could not be checked
//   failed    : permission is OK but the phone could not give a (valid) position
export type LocationStatus = 'loading' | 'ready' | 'denied' | 'unknown' | 'failed';

export function locationMessage(status: LocationStatus): string {
  switch (status) {
    case 'loading':
      return 'Finding your location...';
    case 'ready':
      return 'Sorted by distance from you.';
    case 'denied':
      return 'Location permission is off, so distances are not shown.';
    case 'unknown':
      return 'Could not check the location permission, so distances are not shown.';
    case 'failed':
      return 'Could not get your location. Make sure Location is turned on, then try again.';
  }
}

const LOCATION_TIMEOUT_MS = 15000; // give up after 15 seconds (for example indoors with no signal)

// Gets the phone's position. Throws an error if it takes too long or the coordinates are invalid.
async function getDevicePosition(): Promise<Position> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Location timeout')), LOCATION_TIMEOUT_MS);
  });

  try {
    // whichever finishes first wins: the real position or the 15-second timeout
    const result = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      timeout,
    ]);
    const { latitude, longitude } = result.coords;
    if (!isValidCoordinate(latitude, longitude)) {
      throw new Error('Invalid coordinates from the device');
    }
    return { latitude, longitude };
  } finally {
    clearTimeout(timer); // always stop the timer
  }
}

// Message shown when the hospitals list is empty. This is a normal result, not an error.
export function hospitalsEmptyMessage(search: string, onlyBloodBanks: boolean): string {
  const text = search.trim().replace(/\s+/g, ' ');
  const what = onlyBloodBanks ? 'blood banks' : 'hospitals';
  if (text === '') return `No ${what} found.`;
  return `No ${what} match "${text}". Check the spelling or clear the search.`;
}

// The distances the user can choose in Find Donors (km).
export const DONOR_DISTANCES = [5, 10, 20];

export function isBloodType(value: string): value is BloodType {
  return (BLOOD_TYPES as string[]).includes(value);
}

export function isSupportedDistance(km: number): boolean {
  return DONOR_DISTANCES.includes(km);
}

// Donors who can give to the patient's blood type (canGiveTo) within the distance, nearest first.
export function findDonors(donors: Donor[], bloodType: BloodType | null, maxDistance: number): Donor[] {
  if (!bloodType || !isBloodType(bloodType) || !isSupportedDistance(maxDistance)) return [];
  return donors
    .filter((d) => d.distance <= maxDistance && canGiveTo(d.bloodType, bloodType))
    .sort((a, b) => a.distance - b.distance);
}

export function donorCountText(count: number): string {
  return count === 1 ? '1 donor found' : `${count} donors found`;
}

export function donorsEmptyMessage(bloodType: BloodType, maxDistance: number): string {
  const message = `No donors who can give to ${bloodType} within ${maxDistance} km.`;
  const biggest = Math.max(...DONOR_DISTANCES);
  return maxDistance < biggest ? `${message} Try a bigger distance.` : message;
}

// ---------- Hospitals Map screen ----------

export function useHospitalsViewModel() {
  const [rows, setRows] = useState<HospitalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [onlyBloodBanks, setOnlyBloodBanks] = useState(false);
  const [userPosition, setUserPosition] = useState<Position | null>(null);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('loading');
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [selectedHospitalId, setSelectedHospitalId] = useState<string | null>(null);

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

  // Step 1: ask for permission. Step 2: if allowed, get the position.
  // Called once when the screen opens, and again only when the user taps "Try again".
  async function loadLocation() {
    setLocationStatus('loading');

    let permission;
    try {
      permission = await Location.requestForegroundPermissionsAsync();
    } catch (e) {
      setUserPosition(null);
      setLocationStatus('unknown');
      return;
    }

    setCanAskAgain(permission.canAskAgain);
    if (permission.status !== 'granted') {
      setUserPosition(null);
      setLocationStatus(permission.status === 'denied' ? 'denied' : 'unknown');
      return;
    }

    try {
      setUserPosition(await getDevicePosition());
      setLocationStatus('ready');
    } catch (e) {
      setUserPosition(null);
      setLocationStatus('failed');
    }
  }

  // When the phone will not show the permission popup again, the user must allow it in Settings.
  async function openLocationSettings() {
    try {
      await Linking.openSettings();
    } catch (e) {
      // nothing else we can do; the message on screen already explains the problem
    }
  }

  // [] = run only once, when the screen opens (not on every render)
  useEffect(() => {
    loadHospitals();
    loadLocation();
  }, []);

  // distance is null for every hospital until we have the user's position
  const hospitals = sortHospitals(filterHospitals(addDistances(rows, userPosition), search, onlyBloodBanks));
  // the hospital chosen on the map (null if none, or if the filters now hide it)
  const selectedHospital = hospitals.find((h) => h.id === selectedHospitalId) ?? null;
  const hasSearch = normalizeSearch(search) !== '';
  const emptyMessage = hospitalsEmptyMessage(search, onlyBloodBanks);

  return {
    hospitals,
    loading,
    error,
    notice,
    reload: loadHospitals,
    locationStatus,
    userPosition, // the user's position (null if unknown), passed to the map
    locationMessage: locationMessage(locationStatus),
    hasLocationProblem: locationStatus === 'denied' || locationStatus === 'unknown' || locationStatus === 'failed',
    retryLocation: loadLocation,
    showOpenSettings: locationStatus === 'denied' && !canAskAgain,
    openLocationSettings,
    selectedHospital,
    selectHospital: (id: string) => setSelectedHospitalId(id),
    clearSelectedHospital: () => setSelectedHospitalId(null),
    search,
    setSearch,
    hasSearch,
    clearSearch: () => setSearch(''),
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
  const [selectionError, setSelectionError] = useState('');

  // Only accepts one of the 8 blood types in BLOOD_TYPES.
  function selectBloodType(value: string) {
    if (!isBloodType(value)) {
      setSelectionError('Please choose one of the blood types shown.');
      return;
    }
    setSelectionError('');
    setBloodType(value);
  }

  // Only accepts one of the distances in DONOR_DISTANCES.
  function selectDistance(km: number) {
    if (!isSupportedDistance(km)) {
      setSelectionError(`Please choose one of these distances: ${DONOR_DISTANCES.join(', ')} km.`);
      return;
    }
    setSelectionError('');
    setMaxDistance(km);
  }

  const bloodTypeError = bloodType ? '' : 'Choose the blood type the patient needs.';
  const donors = findDonors(DONORS, bloodType, maxDistance);
  // the count and the empty message come from the same list the screen shows
  const countText = bloodType ? donorCountText(donors.length) : '';
  const emptyMessage = bloodType ? donorsEmptyMessage(bloodType, maxDistance) : '';

  return {
    donors,
    countText,
    emptyMessage,
    bloodType,
    selectBloodType,
    bloodTypeError,
    selectionError,
    maxDistance,
    selectDistance,
    distances: DONOR_DISTANCES,
  };
}
