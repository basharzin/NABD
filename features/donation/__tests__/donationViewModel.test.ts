// the ViewModel file also loads Supabase, which cannot run in a test, so we replace it with a fake (Lab 7)
jest.mock('@/shared/supabase', () => ({ supabase: {} }));

import { canMarkAsDonated, checkBookingTime, getEligibility, getRequestSlots } from '@/features/donation/viewmodels/donationViewModel';
import { Donation } from '@/shared/models/types';

// a fixed "today", so the tests give the same result on any day
const today = new Date('2026-12-08T12:00:00');

describe('getEligibility (90-day rule)', () => {
  test('a user who never donated can donate', () => {
    expect(getEligibility('', today).canDonate).toBe(true);
  });

  test('30 days after a donation the user must wait 60 more days', () => {
    const result = getEligibility('2026-11-08', today);
    expect(result.canDonate).toBe(false);
    expect(result.daysLeft).toBe(60);
  });

  test('100 days after a donation the user can donate again', () => {
    expect(getEligibility('2026-08-30', today).canDonate).toBe(true);
  });
});

describe('canMarkAsDonated', () => {
  const booking: Donation = {
    id: 'd1',
    donorId: 'u1',
    hospitalId: 'h1',
    date: '2026-12-08',
    time: '10:00',
    status: 'Booked',
    units: 1,
  };

  test('a booking for today can be marked as donated', () => {
    expect(canMarkAsDonated(booking, '', today)).toBe(true);
  });

  test('a booking in the future cannot be marked yet', () => {
    expect(canMarkAsDonated({ ...booking, date: '2026-12-10' }, '', today)).toBe(false);
  });

  test('a booking later today cannot be marked before its time', () => {
    // today is 12:00, the booking is at 15:30
    expect(canMarkAsDonated({ ...booking, time: '15:30' }, '', today)).toBe(false);
  });

  test('a second booking on the same day cannot be marked after the first one', () => {
    // the user already donated on 2026-12-08, so another donation that day is not allowed
    expect(canMarkAsDonated(booking, '2026-12-08', today)).toBe(false);
  });

  test('a completed donation cannot be marked again', () => {
    expect(canMarkAsDonated({ ...booking, status: 'Completed' }, '', today)).toBe(false);
  });
});

describe('checkBookingTime (form validation for a request booking)', () => {
  // the request closes today at 21:00, and now is 12:00
  const deadline = new Date('2026-12-08T21:00:00');

  test('a time between now and the deadline is accepted', () => {
    expect(checkBookingTime('2026-12-08', '14:30', deadline, today)).toBe('');
  });

  test('a time in the wrong format is rejected', () => {
    expect(checkBookingTime('2026-12-08', '2:30', deadline, today)).not.toBe('');
    expect(checkBookingTime('2026-12-08', '25:00', deadline, today)).not.toBe('');
  });

  test('a time that already passed is rejected', () => {
    expect(checkBookingTime('2026-12-08', '11:59', deadline, today)).toContain('already passed');
  });

  test('a time after the request closes is rejected', () => {
    expect(checkBookingTime('2026-12-08', '21:30', deadline, today)).toContain('closes');
  });
});

describe('getRequestSlots (half hours left for a request)', () => {
  test('an urgent request gives every half hour from now until it closes', () => {
    // now is 12:00, the request closes at 14:00
    const slots = getRequestSlots('2026-12-08', new Date('2026-12-08T14:00:00'), today);
    expect(slots).toEqual(['12:30', '13:00', '13:30', '14:00']);
  });

  test('a half hour that has passed is removed', () => {
    // now is 12:40, so 12:30 is gone
    const later = new Date('2026-12-08T12:40:00');
    const slots = getRequestSlots('2026-12-08', new Date('2026-12-08T14:00:00'), later);
    expect(slots).toEqual(['13:00', '13:30', '14:00']);
  });

  test('the request goes past midnight: the next day starts at 00:00', () => {
    // posted at 20:00, closes at 05:00 the next day
    const slots = getRequestSlots('2026-12-09', new Date('2026-12-09T05:00:00'), new Date('2026-12-08T20:00:00'));
    expect(slots[0]).toBe('00:00');
    expect(slots[slots.length - 1]).toBe('05:00');
  });
});
