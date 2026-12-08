import { useState } from 'react';
import {
  bookDonation,
  cancelDonation,
  getBloodBanks,
  completeDonation,
  getActiveBooking,
  getMyDonations,
  saveLastDonation,
} from '@/features/donation/api';
import { useApp } from '@/shared/AppContext';
import { Donation, Hospital } from '@/shared/models/types';
import { HOSPITALS } from '@/shared/models/data';

export const DAYS_BETWEEN_DONATIONS = 90;

const ONE_DAY = 1000 * 60 * 60 * 24;

// number of days from a "YYYY-MM-DD" date until today
export function daysSince(date: string, today: Date = new Date()): number {
  return Math.floor((today.getTime() - new Date(date).getTime()) / ONE_DAY);
}

// the 90-day rule. lastDonation is "" when the user has never donated.
export function getEligibility(lastDonation: string, today: Date = new Date()) {
  if (lastDonation === '') {
    return { canDonate: true, days: 0, daysLeft: 0, nextDate: null as Date | null };
  }
  const days = daysSince(lastDonation, today);
  const daysLeft = Math.max(0, DAYS_BETWEEN_DONATIONS - days);
  const nextDate = new Date(lastDonation);
  nextDate.setDate(nextDate.getDate() + DAYS_BETWEEN_DONATIONS);
  return { canDonate: daysLeft === 0, days, daysLeft, nextDate: nextDate as Date | null };
}

// the exact date and time of an appointment
export function appointmentTime(donation: Donation): Date {
  return new Date(`${donation.date}T${donation.time}:00`);
}

// "I donated" can only be pressed once the appointment time has come,
// and only if 90 days had passed since the last donation on that day
export function canMarkAsDonated(donation: Donation, lastDonation: string, now: Date = new Date()): boolean {
  if (donation.status !== 'Booked') return false;
  if (appointmentTime(donation) > now) return false;
  return getEligibility(lastDonation, new Date(donation.date)).canDonate;
}

// every half hour of the day: "00:00", "00:30", "01:00" ... "23:30"
export const HALF_HOURS = Array.from({ length: 48 }, (_, i) => {
  const hour = String(Math.floor(i / 2)).padStart(2, '0');
  const minute = i % 2 === 0 ? '00' : '30';
  return `${hour}:${minute}`;
});

// the half hours a donor can still choose on a day for a request:
// after now, and not after the request closes
export function getRequestSlots(day: string, deadline: Date, now: Date = new Date()): string[] {
  return HALF_HOURS.filter((time) => {
    const slot = new Date(`${day}T${time}:00`);
    return slot > now && slot <= deadline;
  });
}

// checks the time the donor chose for a request booking.
// returns an error message, or "" when the time is OK.
export function checkBookingTime(day: string, time: string, deadline: Date, now: Date = new Date()): string {
  if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time)) {
    return 'Please write the time as HH:MM, for example 14:30.';
  }
  const chosen = new Date(`${day}T${time}:00`);
  if (chosen <= now) {
    return 'This time has already passed. Please choose a later time.';
  }
  if (chosen > deadline) {
    return `The request closes on ${deadline.toDateString()} at ${deadline.toTimeString().slice(0, 5)}. Please choose an earlier time.`;
  }
  return '';
}

export function useDonationViewModel() {
  const { user, setUser, donations, setDonations, requests, setRequests } = useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // starts with the sample list, then the real list from Supabase replaces it
  const [bloodBanks, setBloodBanks] = useState<Hospital[]>(HOSPITALS.filter((h) => h.hasBloodBank));

  const { canDonate, days, daysLeft, nextDate } = getEligibility(user.lastDonation);

  // only this user's donations
  const myDonations = donations.filter((d) => d.donorId === user.id);
  // a donor can only have one booked appointment at a time
  const activeBooking = myDonations.find((d) => d.status === 'Booked');

  async function loadDonations() {
    if (!user.id) return; // the profile is not loaded yet
    setLoading(true);
    setError('');
    try {
      const data = await getMyDonations(user.id);
      setDonations(data);
    } catch (e) {
      setError('Could not load your donations. Check your internet and try again.');
    } finally {
      setLoading(false);
    }
  }

  // load the blood banks from the "hospitals" table
  async function loadBloodBanks() {
    try {
      const data = await getBloodBanks();
      if (data.length > 0) setBloodBanks(data);
    } catch (e) {
      // no internet: keep the sample list, so the donor can still choose
      console.warn('Could not load blood banks', e);
    }
  }

  // save a new appointment. requestId is null for a normal donation.
  async function bookAppointment(
    hospitalId: string,
    date: string,
    time: string,
    units: number,
    requestId: string | null,
  ) {
    // check Supabase too, in case the list on the phone is not up to date
    let active: Donation | null;
    try {
      active = await getActiveBooking(user.id);
    } catch (e) {
      throw new Error('Could not book your appointment. Check your internet and try again.');
    }
    if (active) {
      throw new Error(`You already have a booked appointment on ${active.date}. Donate first, then book again.`);
    }

    let saved: Donation;
    try {
      saved = await bookDonation({
        donorId: user.id,
        hospitalId,
        date,
        time,
        status: 'Booked',
        units,
        requestId,
      });
    } catch (e) {
      throw new Error('Could not book your appointment. Check your internet and try again.');
    }
    setDonations([saved, ...donations]);
  }

  // the donor pressed "I donated"
  async function markAsDonated(donation: Donation) {
    if (!canMarkAsDonated(donation, user.lastDonation)) {
      throw new Error('This appointment cannot be marked as donated.');
    }
    await completeDonation(donation.id);
    await saveLastDonation(user.id, donation.date);

    setDonations(donations.map((d) => (d.id === donation.id ? { ...d, status: 'Completed' } : d)));
    // the 90 days start from this date
    setUser({ ...user, lastDonation: donation.date });
    // the request now needs fewer units
    if (donation.requestId) {
      setRequests(
        requests.map((r) =>
          r.id === donation.requestId ? { ...r, unitsDonated: (r.unitsDonated ?? 0) + donation.units } : r,
        ),
      );
    }
  }

  // the donor cancelled: delete the appointment, so they can book again
  async function cancelBooking(donation: Donation) {
    await cancelDonation(donation.id);
    setDonations(donations.filter((d) => d.id !== donation.id));
  }

  function getRequest(id: string) {
    return requests.find((r) => r.id === id);
  }

  return {
    user,
    donations: myDonations,
    activeBooking,
    loading,
    error,
    loadDonations,
    bloodBanks,
    loadBloodBanks,
    canDonate,
    days,
    daysLeft,
    nextDate,
    bookAppointment,
    markAsDonated,
    cancelBooking,
    getRequest,
  };
}
