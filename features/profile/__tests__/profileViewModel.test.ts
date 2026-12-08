import { Notification } from '@/shared/models/types';
import {
  countUnread,
  filterForBloodType,
  validateProfile,
} from '@/features/profile/viewmodels/profileViewModel';

// api.ts and AppContext use Supabase, so we mock them
jest.mock('@/features/profile/api', () => ({}));
jest.mock('@/shared/AppContext', () => ({}));

function makeNotification(id: string, read: boolean, bloodType?: Notification['bloodType']): Notification {
  return { id, title: 'Test', message: 'Test message', date: '2026-12-08', read, bloodType };
}

describe('countUnread', () => {
  test('counts only the notifications that are not read', () => {
    const list = [makeNotification('1', false), makeNotification('2', true), makeNotification('3', false)];
    expect(countUnread(list)).toBe(2);
  });

  test('an empty list gives 0', () => {
    expect(countUnread([])).toBe(0);
  });
});

describe('filterForBloodType', () => {
  const list = [
    makeNotification('o-neg', false, 'O-'),
    makeNotification('a-pos', false, 'A+'),
    makeNotification('ab-pos', false, 'AB+'),
    makeNotification('reminder', false),
  ];

  test('an O+ donor sees A+, AB+ and the reminder, but not O-', () => {
    const ids = filterForBloodType(list, 'O+').map((n) => n.id);
    expect(ids).toEqual(['a-pos', 'ab-pos', 'reminder']);
  });

  test('an AB+ donor sees only AB+ and the reminder', () => {
    const ids = filterForBloodType(list, 'AB+').map((n) => n.id);
    expect(ids).toEqual(['ab-pos', 'reminder']);
  });
});

describe('validateProfile', () => {
  test('a correct form gives no error', () => {
    expect(validateProfile('Omar Hassan', '01001234567', 'Nasr City', 'O+')).toBe('');
  });

  test('an empty name gives an error', () => {
    expect(validateProfile('   ', '01001234567', '', 'O+')).toBe('Please enter your name.');
  });

  test('a name longer than 50 characters gives an error', () => {
    expect(validateProfile('a'.repeat(51), '01001234567', '', 'O+')).toBe('Name must be at most 50 characters.');
  });

  test('a wrong phone gives an error', () => {
    const message = 'Phone must be 11 digits and start with 01.';
    expect(validateProfile('Omar', '0100123456', '', 'O+')).toBe(message); // 10 digits
    expect(validateProfile('Omar', '02001234567', '', 'O+')).toBe(message); // starts with 02
    expect(validateProfile('Omar', '0100123456a', '', 'O+')).toBe(message); // has a letter
  });

  test('no blood type gives an error', () => {
    expect(validateProfile('Omar', '01001234567', '', null)).toBe('Please choose your blood type.');
  });
});
