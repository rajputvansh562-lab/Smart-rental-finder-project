import type {
  AvailabilityStatus,
  Facility,
  GenderPolicy,
  PropertyType,
  RoomType,
  VerificationStatus,
} from "@/types/rental";

export const PROPERTY_TYPES: readonly PropertyType[] = ["PG", "Hostel", "Rental Room", "Apartment"];
export const ROOM_TYPES: readonly RoomType[] = [
  "Single Sharing",
  "Double Sharing",
  "Triple Sharing",
  "Private Room",
];
export const GENDER_POLICIES: readonly GenderPolicy[] = [
  "Boys Only",
  "Girls Only",
  "Co-Living / Any",
];
export const AVAILABILITY_STATUSES: readonly AvailabilityStatus[] = [
  "Available",
  "Limited Rooms",
  "Full",
];
export const VERIFICATION_STATUSES: readonly VerificationStatus[] = [
  "verified",
  "pending",
  "rejected",
];
export const FACILITIES: readonly Facility[] = [
  "Wi-Fi",
  "Food Included",
  "AC",
  "Laundry",
  "Parking",
  "Security",
  "CCTV",
  "Power Backup",
  "Attached Bathroom",
  "Furnished Room",
];

/** Returns the allowed value equal to `value`, or the fallback. */
export function oneOf<const T extends string>(allowed: readonly T[], value: unknown, fallback: T): T {
  return allowed.find((item) => item === value) ?? fallback;
}

/** Keeps the entries of `value` that are allowed values, in their original order. */
export function manyOf<T extends string>(allowed: readonly T[], value: unknown): T[] {
  if (!Array.isArray(value)) return [];
  const result: T[] = [];
  for (const entry of value) {
    const match = allowed.find((item) => item === entry);
    if (match) result.push(match);
  }
  return result;
}

export function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((entry): entry is string => typeof entry === "string");
}
