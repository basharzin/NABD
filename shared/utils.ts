import { HOSPITALS } from "@/shared/models/data";
import { BloodType, Request } from "@/shared/models/types";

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

// ---- request rules ----

export const URGENT_REQUEST_HOURS = 9; // an urgent request stays open for 9 hours
export const NORMAL_REQUEST_DAYS = 3; // a normal request stays open for 3 days

const ONE_HOUR = 1000 * 60 * 60;

// the time a request closes
export function getRequestDeadline(request: Request): Date {
  const posted = new Date(request.created_at ?? request.date);
  const hours = request.urgent ? URGENT_REQUEST_HOURS : NORMAL_REQUEST_DAYS * 24;
  return new Date(posted.getTime() + hours * ONE_HOUR);
}

// how many units are still needed
export function unitsLeft(request: Request): number {
  return Math.max(0, request.units - (request.unitsDonated ?? 0));
}

// a request is shown until it has all its units or its time is over
export function isRequestOpen(request: Request, now: Date = new Date()): boolean {
  return unitsLeft(request) > 0 && now < getRequestDeadline(request);
}

// text under the request, for example "Needed today, 5 hours left" or "Open until 11 Dec"
export function requestTimeText(request: Request, now: Date = new Date()): string {
  const deadline = getRequestDeadline(request);
  if (now >= deadline) return "Closed";
  if (request.urgent) {
    const hours = Math.ceil((deadline.getTime() - now.getTime()) / ONE_HOUR);
    return `Needed today, ${hours} ${hours === 1 ? "hour" : "hours"} left`;
  }
  return `Open until ${deadline.toDateString()}`;
}

// "2026-12-08" for a date, using the phone's own date
export function toDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}
