import { calculateDistanceKm } from "@/utils/distance";

export interface PropertyFilterInput {
  city?: string | undefined;
  locality?: string | undefined;
  q?: string | undefined;
  minBudget?: number | undefined;
  maxBudget?: number | undefined;
  propertyTypes?: string[] | undefined;
  roomTypes?: string[] | undefined;
  gender?: string | undefined;
  facilities?: string[] | undefined;
  verifiedOnly?: boolean | undefined;
  maxDistanceKm?: number | null | undefined;
  destLat?: number | undefined;
  destLng?: number | undefined;
  sortBy?: string | undefined;
}

interface FilterableProperty {
  name: string;
  city: string;
  locality: string;
  address: string;
  nearby_hub: string;
  description: string;
  lat: number;
  lng: number;
  monthly_rent: number;
  property_type: string;
  gender_allowed: string;
  verification_status: string;
  owner_verified: boolean;
  rating: number;
  room_types: unknown;
  facilities: unknown;
}

function listIncludes(list: unknown, value: string): boolean {
  return Array.isArray(list) && list.includes(value);
}

/** Applies the Explore page filters and sort order to listing rows. */
export function filterAndSortProperties<T extends FilterableProperty>(
  rows: T[],
  filters: PropertyFilterInput,
): T[] {
  let result = rows;
  const { city, minBudget, maxBudget, gender } = filters;

  if (city && city !== "All") {
    result = result.filter((p) => p.city.toLowerCase() === city.toLowerCase());
  }
  if (minBudget !== undefined) result = result.filter((p) => p.monthly_rent >= minBudget);
  if (maxBudget !== undefined) result = result.filter((p) => p.monthly_rent <= maxBudget);

  const types = (filters.propertyTypes ?? []).filter((type) => type && type !== "Any");
  if (types.length > 0) result = result.filter((p) => types.includes(p.property_type));
  if (gender && gender !== "All") result = result.filter((p) => p.gender_allowed === gender);
  if (filters.verifiedOnly) {
    result = result.filter((p) => p.verification_status === "verified" && p.owner_verified);
  }

  const locality = filters.locality?.trim().toLowerCase();
  if (locality) {
    result = result.filter(
      (p) =>
        p.locality.toLowerCase().includes(locality) || p.address.toLowerCase().includes(locality),
    );
  }
  const query = filters.q?.trim().toLowerCase();
  if (query) {
    result = result.filter((p) =>
      [p.name, p.city, p.locality, p.nearby_hub, p.description].some((field) =>
        field.toLowerCase().includes(query),
      ),
    );
  }
  const rooms = filters.roomTypes ?? [];
  if (rooms.length > 0) {
    result = result.filter((p) => rooms.some((room) => listIncludes(p.room_types, room)));
  }
  const facilities = filters.facilities ?? [];
  if (facilities.length > 0) {
    result = result.filter((p) => facilities.every((fac) => listIncludes(p.facilities, fac)));
  }

  const { destLat, destLng, maxDistanceKm } = filters;
  const hasCoords = destLat !== undefined && destLng !== undefined;
  if (hasCoords && maxDistanceKm !== undefined && maxDistanceKm !== null) {
    result = result.filter(
      (p) => calculateDistanceKm(destLat, destLng, p.lat, p.lng) <= maxDistanceKm,
    );
  }

  switch (filters.sortBy) {
    case "rent-asc":
      return result.toSorted((a, b) => a.monthly_rent - b.monthly_rent);
    case "rent-desc":
      return result.toSorted((a, b) => b.monthly_rent - a.monthly_rent);
    case "rating-desc":
      return result.toSorted((a, b) => b.rating - a.rating);
    case "nearest":
      if (!hasCoords) return result;
      return result.toSorted(
        (a, b) =>
          calculateDistanceKm(destLat, destLng, a.lat, a.lng) -
          calculateDistanceKm(destLat, destLng, b.lat, b.lng),
      );
    default:
      return result;
  }
}
