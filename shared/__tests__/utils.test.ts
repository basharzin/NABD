import { canGiveTo } from "@/shared/utils";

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
