import {
  calculateDistanceKm,
  filterHospitals,
  HospitalItem,
  sortHospitals,
} from '@/features/map/viewmodels/hospitalsViewModel';

// The ViewModel imports api.ts (Supabase + AsyncStorage), which only work on the phone.
// We test plain functions only, so we replace api.ts with an empty object during the tests.
jest.mock('@/features/map/api', () => ({}));

// Builds a test hospital. Only name, hasBloodBank and distance matter for these tests.
function makeHospital(name: string, hasBloodBank: boolean, distance: number | null): HospitalItem {
  return {
    id: name,
    name,
    area: 'Cairo',
    phone: '',
    hours: '',
    latitude: 30,
    longitude: 31,
    hasBloodBank,
    lowStock: [],
    distance,
  };
}

describe('calculateDistanceKm', () => {
  // Kasr Al Ainy and Ain Shams University Hospital (coordinates from the sample data)
  const kasr = { lat: 30.0318, lon: 31.229 };
  const ainShams = { lat: 30.0757, lon: 31.282 };

  test('Kasr Al Ainy to Ain Shams is about 7.06 km', () => {
    const km = calculateDistanceKm(kasr.lat, kasr.lon, ainShams.lat, ainShams.lon);
    expect(km).toBeCloseTo(7.06, 1); // allows a small difference (less than 0.05 km)
  });

  test('the distance is the same in both directions', () => {
    const there = calculateDistanceKm(kasr.lat, kasr.lon, ainShams.lat, ainShams.lon);
    const back = calculateDistanceKm(ainShams.lat, ainShams.lon, kasr.lat, kasr.lon);
    expect(there).toBeCloseTo(back as number, 6);
  });

  test('the same point gives 0', () => {
    expect(calculateDistanceKm(kasr.lat, kasr.lon, kasr.lat, kasr.lon)).toBe(0);
  });

  test('invalid coordinates give null (not 0)', () => {
    expect(calculateDistanceKm(95, 31, 30, 31)).toBeNull(); // latitude above 90
    expect(calculateDistanceKm(30, -200, 30, 31)).toBeNull(); // longitude below -180
    expect(calculateDistanceKm(NaN, 31, 30, 31)).toBeNull(); // not a number
    expect(calculateDistanceKm(null as unknown as number, 31, 30, 31)).toBeNull(); // missing in the database
  });
});

describe('filterHospitals', () => {
  const hospitals = [
    makeHospital('Kasr Al Ainy Hospital', true, null),
    makeHospital('Ain Shams University Hospital', true, null),
    makeHospital('El Demerdash Hospital', false, null),
    makeHospital('National Blood Transfusion Center', true, null),
  ];
  const names = (list: HospitalItem[]) => list.map((h) => h.name);

  test('search finds hospitals by name', () => {
    expect(names(filterHospitals(hospitals, 'kasr', false))).toEqual(['Kasr Al Ainy Hospital']);
  });

  test('search ignores upper/lower case and extra spaces', () => {
    expect(names(filterHospitals(hospitals, '  KASR   al ', false))).toEqual(['Kasr Al Ainy Hospital']);
  });

  test('blood banks only removes hospitals without a blood bank', () => {
    const result = filterHospitals(hospitals, '', true);
    expect(result).toHaveLength(3);
    expect(names(result)).not.toContain('El Demerdash Hospital');
  });

  test('search and blood banks only work together', () => {
    expect(names(filterHospitals(hospitals, 'hospital', true))).toEqual([
      'Kasr Al Ainy Hospital',
      'Ain Shams University Hospital',
    ]);
  });

  test('an empty or spaces-only search keeps every hospital', () => {
    expect(filterHospitals(hospitals, '', false)).toHaveLength(4);
    expect(filterHospitals(hospitals, '   ', false)).toHaveLength(4);
  });

  test('a search with no match gives an empty list', () => {
    expect(filterHospitals(hospitals, 'xyz', false)).toEqual([]);
  });
});

describe('sortHospitals', () => {
  const names = (list: HospitalItem[]) => list.map((h) => h.name);

  test('known distances are sorted nearest first', () => {
    const list = [makeHospital('A', true, 7.1), makeHospital('B', true, 1.5), makeHospital('C', true, 3)];
    expect(names(sortHospitals(list))).toEqual(['B', 'C', 'A']);
  });

  test('unknown distances come after known distances', () => {
    const list = [makeHospital('A', true, null), makeHospital('B', true, 5), makeHospital('C', true, 2)];
    expect(names(sortHospitals(list))).toEqual(['C', 'B', 'A']);
  });

  test('hospitals with unknown distances are sorted by name', () => {
    const list = [makeHospital('Zayed', true, null), makeHospital('Abbassia', true, null), makeHospital('Maadi', true, null)];
    expect(names(sortHospitals(list))).toEqual(['Abbassia', 'Maadi', 'Zayed']);
  });

  test('the original list is not changed', () => {
    const list = [makeHospital('A', true, 9), makeHospital('B', true, 1)];
    sortHospitals(list);
    expect(names(list)).toEqual(['A', 'B']);
  });
});
