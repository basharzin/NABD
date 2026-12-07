import { HOSPITALS } from "@/shared/models/data";
import { BloodType } from "@/shared/models/types";

// which patients each donor type can give to
const CAN_GIVE_TO: Record<BloodType, BloodType[]> = {
  "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
  "O+": ["O+", "A+", "B+", "AB+"],
  "A-": ["A-", "A+", "AB-", "AB+"],
  "A+": ["A+", "AB+"],
  "B-": ["B-", "B+", "AB-", "AB+"],
  "B+": ["B+", "AB+"],
  "AB-": ["AB-", "AB+"],
  "AB+": ["AB+"],
};

export function canGiveTo(donor: BloodType, patient: BloodType) {
  return CAN_GIVE_TO[donor].includes(patient);
}

export function getHospitalName(id: string) {
  const hospital = HOSPITALS.find((h) => h.id === id);
  return hospital ? hospital.name : "Unknown hospital";
}
