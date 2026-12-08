import { canGiveTo, isRequestOpen, unitsLeft } from "@/shared/utils";

describe("canGiveTo", () => {
  test("O- can give to every blood type", () => {
    expect(canGiveTo("O-", "O-")).toBe(true);
    expect(canGiveTo("O-", "A+")).toBe(true);
    expect(canGiveTo("O-", "AB+")).toBe(true);
  });

  test("AB+ can only give to AB+", () => {
    expect(canGiveTo("AB+", "AB+")).toBe(true);
    expect(canGiveTo("AB+", "O+")).toBe(false);
    expect(canGiveTo("AB+", "A-")).toBe(false);
  });

  test("A+ cannot give to O+", () => {
    expect(canGiveTo("A+", "O+")).toBe(false);
  });
});

describe('request rules', () => {
  const request = {
    id: 'r1',
    requesterId: 'u1',
    bloodType: 'O+' as const,
    units: 3,
    hospitalId: 'h1',
    phone: '01012345678',
    urgent: true,
    note: '',
    date: '2026-12-08',
    created_at: '2026-12-08T10:00:00',
    unitsDonated: 1,
  };

  test('units left = units needed - units donated', () => {
    expect(unitsLeft(request)).toBe(2);
  });

  test('an urgent request is open for 9 hours only', () => {
    expect(isRequestOpen(request, new Date('2026-12-08T18:00:00'))).toBe(true);
    expect(isRequestOpen(request, new Date('2026-12-08T20:00:00'))).toBe(false);
  });

  test('a normal request is open for 3 days', () => {
    const normal = { ...request, urgent: false };
    expect(isRequestOpen(normal, new Date('2026-12-10T10:00:00'))).toBe(true);
    expect(isRequestOpen(normal, new Date('2026-12-11T11:00:00'))).toBe(false);
  });

  test('a request with all its units donated is closed', () => {
    expect(isRequestOpen({ ...request, unitsDonated: 3 }, new Date('2026-12-08T11:00:00'))).toBe(false);
  });
});
