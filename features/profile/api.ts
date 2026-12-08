import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/shared/supabase';
import { BloodType, Notification, User } from '@/shared/models/types';

export type ProfileChanges = {
  name: string;
  phone: string;
  area: string;
  bloodType: BloodType;
};

export type Settings = {
  available: boolean;
  requestAlerts: boolean;
  reminders: boolean;
  distance: number;
};

// ---------- Supabase ----------

export async function getProfile(userId: string): Promise<User | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;

  return {
    id: data.id,
    name: data.name,
    email: data.email,
    phone: data.phone ?? '',
    area: data.area ?? '',
    bloodType: data.bloodType,
    lastDonation: data.lastDonation ?? '',
  };
}

export async function updateProfile(userId: string, changes: ProfileChanges): Promise<void> {
  const { data, error } = await supabase.from('profiles').update(changes).eq('id', userId).select();
  if (error) throw new Error(error.message);
  // RLS can block the update without an error, then 0 rows come back
  if (data.length === 0) throw new Error('Profile not updated');
}

export async function getNotifications(): Promise<Notification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .order('date', { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return data as Notification[];
}

// ---------- AsyncStorage ----------

export async function saveSettings(settings: Settings): Promise<void> {
  await AsyncStorage.setItem('settings', JSON.stringify(settings));
}

export async function loadSettings(): Promise<Settings | null> {
  const text = await AsyncStorage.getItem('settings');
  return text ? JSON.parse(text) : null;
}

// each account has its own list, so two accounts on the same phone do not share it
export async function saveReadIds(userId: string, ids: string[]): Promise<void> {
  await AsyncStorage.setItem(`readNotifications-${userId}`, JSON.stringify(ids));
}

export async function loadReadIds(userId: string): Promise<string[]> {
  const text = await AsyncStorage.getItem(`readNotifications-${userId}`);
  return text ? JSON.parse(text) : [];
}
