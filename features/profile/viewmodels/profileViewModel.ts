import { useEffect, useState } from 'react';
import { useApp } from '@/shared/AppContext';
import { BloodType, Notification } from '@/shared/models/types';
import { canGiveTo } from '@/shared/utils';
import {
  getNotifications,
  getProfile,
  loadReadIds,
  loadSettings,
  saveReadIds,
  saveSettings,
  Settings,
  updateProfile,
} from '@/features/profile/api';

// returns '' when the form is ok
export function validateProfile(name: string, phone: string, area: string, bloodType: BloodType | null) {
  if (!name.trim()) return 'Please enter your name.';
  if (name.trim().length > 50) return 'Name must be at most 50 characters.';
  if (!/^01[0-9]{9}$/.test(phone.trim())) return 'Phone must be 11 digits and start with 01.';
  if (area.trim().length > 50) return 'Area must be at most 50 characters.';
  if (!bloodType) return 'Please choose your blood type.';
  return '';
}

// notifications without a blood type are for everyone
export function filterForBloodType(list: Notification[], bloodType: BloodType) {
  return list.filter((n) => !n.bloodType || canGiveTo(bloodType, n.bloodType));
}

export function countUnread(list: Notification[]) {
  return list.filter((n) => !n.read).length;
}

export function useProfileViewModel() {
  const { user, setUser } = useApp();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user.id) loadProfile();
  }, [user.id]);

  async function loadProfile() {
    setError('');
    try {
      const profile = await getProfile(user.id);
      if (profile) setUser(profile);
    } catch (e) {
      console.warn('Could not load profile', e);
      setError('Could not load your profile. Check your internet and try again.');
    }
  }

  async function saveProfile(name: string, phone: string, area: string, bloodType: BloodType | null) {
    if (!user.id) {
      setError('You are not logged in. Please log in again.');
      return false;
    }
    const message = validateProfile(name, phone, area, bloodType);
    if (message) {
      setError(message);
      return false;
    }

    const changes = { name: name.trim(), phone: phone.trim(), area: area.trim(), bloodType: bloodType as BloodType };
    setError('');
    setSaving(true);
    try {
      await updateProfile(user.id, changes);
      setUser({ ...user, ...changes });
      return true;
    } catch (e) {
      console.warn('Could not save profile', e);
      setError('Could not save your profile. Check your internet and try again.');
      return false;
    } finally {
      setSaving(false);
    }
  }

  function clearError() {
    setError('');
  }

  return { user, saving, error, saveProfile, clearError };
}

export function useNotificationsViewModel() {
  const { user, notifications, setNotifications } = useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const unreadCount = countUnread(notifications);

  useEffect(() => {
    if (user.id) loadNotifications();
  }, [user.id, user.bloodType]);

  async function loadNotifications() {
    setLoading(true);
    setError('');
    try {
      const data = await getNotifications();
      const readIds = await loadReadIds(user.id);
      const list = data.map((n) => ({ ...n, read: readIds.includes(n.id) }));
      setNotifications(filterForBloodType(list, user.bloodType));
    } catch (e) {
      console.warn('Could not load notifications', e);
      setNotifications([]);
      setError('Could not load notifications. Check your internet and try again.');
    } finally {
      setLoading(false);
    }
  }

  async function saveRead(ids: string[]) {
    try {
      const saved = await loadReadIds(user.id);
      await saveReadIds(user.id, [...saved, ...ids.filter((id) => !saved.includes(id))]);
    } catch (e) {
      console.warn('Could not save read notifications', e);
    }
  }

  function markAsRead(id: string) {
    setNotifications(notifications.map((n) => (n.id === id ? { ...n, read: true } : n)));
    saveRead([id]);
  }

  function markAllAsRead() {
    setNotifications(notifications.map((n) => ({ ...n, read: true })));
    saveRead(notifications.map((n) => n.id));
  }

  return { notifications, unreadCount, loading, error, loadNotifications, markAsRead, markAllAsRead };
}

export function useSettingsViewModel() {
  const [settings, setSettings] = useState<Settings>({ available: true, requestAlerts: true, reminders: true, distance: 10 });
  const [error, setError] = useState('');

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const saved = await loadSettings();
      if (saved) setSettings(saved);
    } catch (e) {
      console.warn('Could not load the settings', e);
      setError('Could not load your saved settings.');
    }
  }

  async function changeSettings(newSettings: Settings) {
    setSettings(newSettings);
    setError('');
    try {
      await saveSettings(newSettings);
    } catch (e) {
      console.warn('Could not save the settings', e);
      setError('Could not save your settings.');
    }
  }

  return { settings, error, changeSettings };
}
