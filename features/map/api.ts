import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/shared/supabase';
import { Hospital } from '@/shared/models/types';

// A row of the "hospitals" table. The table has no distance column:
// the ViewModel works out the distance from the user's location.
export type HospitalRow = Omit<Hospital, 'distance'>;

// ---------- Supabase (online) ----------

export async function getHospitals(): Promise<HospitalRow[]> {
  const { data, error } = await supabase.from('hospitals').select('*').order('name');
  if (error) throw new Error(error.message);
  return data as HospitalRow[];
}

// Returns null when no hospital has this id.
export async function getHospitalById(id: string): Promise<HospitalRow | null> {
  const { data, error } = await supabase.from('hospitals').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as HospitalRow | null;
}

// ---------- AsyncStorage (on the phone) ----------
// The last list loaded from Supabase is saved on the phone,
// so the hospitals still show when there is no internet.

const CACHE_KEY = 'nabd_hospitals';

export async function saveHospitalsCache(hospitals: HospitalRow[]): Promise<void> {
  await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(hospitals));
}

export async function loadHospitalsCache(): Promise<HospitalRow[]> {
  const text = await AsyncStorage.getItem(CACHE_KEY);
  return text ? (JSON.parse(text) as HospitalRow[]) : [];
}
