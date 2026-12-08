import { bookDonation, getMyDonations } from '@/features/donation/api';
import { useApp } from '@/shared/AppContext';
import { Donation } from '@/shared/models/types';
import { useCallback, useState } from 'react';

export const DAYS_BETWEEN_DONATIONS = 90;

const ONE_DAY = 1000 * 60 * 60 * 24;

// first-time: no previous donation recorded
// eligible: the waiting period is over
// waiting: still inside the 90 days
// invalid: lastDonation is malformed or in the future, so booking is blocked
export type EligibilityStatus = 'first-time' | 'eligible' | 'waiting' | 'invalid';

export type Eligibility = {
  status: EligibilityStatus;
  canDonate: boolean;
  hasDonated: boolean;
  days: number; // days since the last donation
  daysLeft: number; // days until the next allowed date
  nextDate: Date | null; // first day the user may donate again
  message: string;
};

// "YYYY-MM-DD" -> local date at midnight, or null if it is not a real date
export function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  // reject dates like 2026-02-30 that JavaScript would roll over to March
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
}

// today's local date at midnight
export function startOfToday(now: Date = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

// add whole calendar days to a date
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

// number of calendar days from one date to another (negative if "to" is earlier)
// uses only year/month/day, so time of day and daylight saving time do not matter
export function calendarDaysBetween(from: Date, to: Date): number {
  const fromDay = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const toDay = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((toDay - fromDay) / ONE_DAY);
}

// "1 day" / "5 days"
export function formatDays(count: number): string {
  return `${count} ${count === 1 ? 'day' : 'days'}`;
}

// the whole 90-day rule in one pure function
export function getEligibility(lastDonation: string, today: Date = startOfToday()): Eligibility {
  if (lastDonation.trim() === '') {
    return {
      status: 'first-time',
      canDonate: true,
      hasDonated: false,
      days: 0,
      daysLeft: 0,
      nextDate: null,
      message: 'You have no previous donation, so you can donate.',
    };
  }

  const last = parseLocalDate(lastDonation.trim());
  const days = last ? calendarDaysBetween(last, today) : 0;

  // malformed or future date: a data problem, so do not allow booking
  if (!last || days < 0) {
    return {
      status: 'invalid',
      canDonate: false,
      hasDonated: true,
      days: 0,
      daysLeft: 0,
      nextDate: null,
      message: 'Your last donation date is not valid. Please correct it in your profile before booking.',
    };
  }

  // nextDate, daysLeft and canDonate all come from the same calculation
  const nextDate = addDays(last, DAYS_BETWEEN_DONATIONS);
  const daysLeft = Math.max(0, calendarDaysBetween(today, nextDate));
  const canDonate = daysLeft === 0;

  return {
    status: canDonate ? 'eligible' : 'waiting',
    canDonate,
    hasDonated: true,
    days,
    daysLeft,
    nextDate,
    message: canDonate
      ? 'You can donate.'
      : `You can donate again in ${formatDays(daysLeft)}, on ${nextDate.toDateString()}.`,
  };
}

// kept for compatibility: days since a "YYYY-MM-DD" date (0 if empty, invalid or in the future)
export function daysSince(date: string, today: Date = startOfToday()): number {
  const last = parseLocalDate(date.trim());
  return last ? Math.max(0, calendarDaysBetween(last, today)) : 0;
}

// newest first by date, then by time ("YYYY-MM-DD" and "HH:MM" sort correctly as text)
export function sortNewestFirst(list: Donation[]): Donation[] {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    if (a.time !== b.time) return a.time < b.time ? 1 : -1;
    return 0;
  });
}

// only the current user's donations (hides the sample data and other users' rows)
export function donationsOfUser(list: Donation[], userId: string): Donation[] {
  if (!userId) return [];
  return sortNewestFirst(list.filter((d) => d.donorId === userId));
}

export function useDonationViewModel() {
  const { user, donations, setDonations } = useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // the list the screens show: this user's donations, newest first
  const myDonations = donationsOfUser(donations, user.id);

  // load the logged-in user's donations from Supabase
  const loadDonations = useCallback(async () => {
    // the profile is not loaded yet, so there is no user id to ask for
    if (!user.id) return;

    setLoading(true);
    setError('');
    try {
      const data = await getMyDonations(user.id);
      setDonations(data);
    } catch (e) {
      console.warn('Could not load donations:', e);
      setError('Could not load your donations. Check your internet and try again.');
    } finally {
      setLoading(false);
    }
  }, [user.id, setDonations]);

  const { status, canDonate, hasDonated, days, daysLeft, nextDate, message } = getEligibility(
    user.lastDonation,
  );

  const [saving, setSaving] = useState(false);

  // save a new appointment in Supabase.
  // returns '' when it worked, or a message to show the user when it did not.
  async function bookAppointment(hospitalId: string, date: string, time: string): Promise<string> {
    if (!user.id) return 'Your profile is still loading. Please try again in a moment.';
    if (!canDonate) return message;
    if (saving) return 'Your appointment is already being saved.';

    setSaving(true);
    try {
      const saved = await bookDonation({
        donorId: user.id,
        hospitalId,
        date,
        time,
        status: 'Booked',
      });
      setDonations([saved, ...donations]);
      return '';
    } catch (e) {
      console.warn('Could not book appointment:', e);
      return 'Could not book your appointment. Check your internet and try again.';
    } finally {
      setSaving(false);
    }
  }

  return {
    user,
    donations: myDonations,
    loading,
    error,
    loadDonations,
    status,
    hasDonated,
    days,
    canDonate,
    daysLeft,
    nextDate,
    message,
    saving,
    bookAppointment,
  };
}
