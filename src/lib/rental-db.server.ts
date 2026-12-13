import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database, Json } from "@/integrations/supabase/types";
import type {
  Property,
  PropertyReport,
  PropertyReview,
  ReviewCategoryRatings,
  RoommateConnectionRequest,
  RoommateProfile,
  UserProfile,
  UserRole,
  VisitRequest,
} from "@/types/rental";
import {
  AVAILABILITY_STATUSES,
  FACILITIES,
  GENDER_POLICIES,
  PROPERTY_TYPES,
  ROOM_TYPES,
  VERIFICATION_STATUSES,
  manyOf,
  oneOf,
  stringList,
} from "@/types/rental-values";

export type Db = SupabaseClient<Database>;
type Tables = Database["public"]["Tables"];
export type PropertyRow = Tables["properties"]["Row"];
export type ReviewRow = Tables["reviews"]["Row"];
export type ProfileRow = Tables["profiles"]["Row"];
export type VisitRow = Tables["visit_requests"]["Row"];
export type RoommateRow = Tables["roommates"]["Row"];
export type RoommateRequestRow = Tables["roommate_requests"]["Row"];
export type ReportRow = Tables["property_reports"]["Row"];

export interface Viewer {
  userId: string;
  role: UserRole;
  /** Reads as the signed-in member, so row-level rules apply. */
  db: Db;
}

/** The service client. Callers verify who is asking before they use it. */
export function adminDb(): Db {
  return supabaseAdmin;
}

function createDataClient(token?: string): Db {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("The backend is not configured.");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      // Opaque sb_ keys are not JWTs: send them as apikey only.
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
      ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
    },
  });
}

/** Highest role a member holds: admin, then owner, then student. */
export async function resolveRole(db: Db, userId: string): Promise<UserRole> {
  const { data } = await db.from("user_roles").select("role").eq("user_id", userId);
  const roles = (data ?? []).map((row) => row.role);
  if (roles.includes("admin")) return "admin";
  if (roles.includes("owner")) return "owner";
  return "student";
}

/**
 * Identifies the caller of a function that also serves signed-out visitors.
 * Returns a visitor client when there is no valid session.
 */
export async function getOptionalViewer(): Promise<{ viewer: Viewer | null; db: Db }> {
  const header = getRequest().headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
  if (token.split(".").length !== 3) return { viewer: null, db: createDataClient() };

  const db = createDataClient(token);
  const { data, error } = await db.auth.getClaims(token);
  const userId = data?.claims.sub;
  if (error || !userId) return { viewer: null, db: createDataClient() };

  const role = await resolveRole(db, userId);
  return { viewer: { userId, role, db }, db };
}

export function toUserProfile(row: ProfileRow, role: UserRole): UserProfile {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role,
    phone: row.phone,
    preferredCity: row.preferred_city,
    collegeOrCompany: row.college_or_company,
    monthlyBudget: row.monthly_budget,
  };
}

export async function loadUserProfile(userId: string): Promise<UserProfile | null> {
  const admin = adminDb();
  const { data } = await admin.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (!data) return null;
  const role = await resolveRole(admin, userId);
  return toUserProfile(data, role);
}

function readNumber(source: Json, key: string): number {
  if (source === null || typeof source !== "object" || Array.isArray(source)) return 0;
  const value = source[key];
  return typeof value === "number" ? value : 0;
}

function toCategories(value: Json | null): ReviewCategoryRatings | undefined {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return undefined;
  return {
    cleanliness: readNumber(value, "cleanliness"),
    food: readNumber(value, "food"),
    facilities: readNumber(value, "facilities"),
    ownerBehaviour: readNumber(value, "ownerBehaviour"),
    overall: readNumber(value, "overall"),
  };
}

export function toReview(row: ReviewRow): PropertyReview {
  return {
    id: row.id,
    author: row.author,
    authorId: row.author_id ?? undefined,
    role: row.role,
    rating: row.rating,
    categories: toCategories(row.categories),
    comment: row.comment,
    date: row.date,
    status: oneOf(["approved", "pending", "rejected"], row.status, "pending"),
  };
}

export function toProperty(row: PropertyRow, reviews: PropertyReview[]): Property {
  return {
    id: row.id,
    name: row.name,
    city: row.city,
    locality: row.locality,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    monthlyRent: row.monthly_rent,
    securityDeposit: row.security_deposit,
    propertyType: oneOf(PROPERTY_TYPES, row.property_type, "PG"),
    roomTypes: manyOf(ROOM_TYPES, row.room_types),
    genderAllowed: oneOf(GENDER_POLICIES, row.gender_allowed, "Co-Living / Any"),
    foodIncluded: row.food_included,
    foodDetails: row.food_details,
    facilities: manyOf(FACILITIES, row.facilities),
    images: stringList(row.images),
    ownerId: row.owner_id ?? "",
    ownerName: row.owner_name,
    ownerPhone: row.owner_phone,
    ownerWhatsapp: row.owner_whatsapp,
    ownerEmail: row.owner_email,
    ownerVerified: row.owner_verified,
    verificationStatus: oneOf(VERIFICATION_STATUSES, row.verification_status, "pending"),
    verificationNotes: row.verification_notes ?? undefined,
    duplicateSuspected: row.duplicate_suspected,
    rating: row.rating,
    reviewCount: row.review_count,
    availability: oneOf(AVAILABILITY_STATUSES, row.availability, "Available"),
    availableBeds: row.available_beds,
    nearbyHub: row.nearby_hub,
    description: row.description,
    houseRules: stringList(row.house_rules),
    securityDetails: row.security_details,
    reviews,
    featured: row.featured,
    createdAt: row.created_at,
  };
}

/** Adds the reviews the given client is allowed to read to each property row. */
export async function withReviews(db: Db, rows: PropertyRow[]): Promise<Property[]> {
  if (rows.length === 0) return [];
  const { data } = await db
    .from("reviews")
    .select("*")
    .in(
      "property_id",
      rows.map((row) => row.id),
    )
    .order("created_at", { ascending: false });

  const byProperty = new Map<string, PropertyReview[]>();
  for (const review of data ?? []) {
    const list = byProperty.get(review.property_id) ?? [];
    list.push(toReview(review));
    byProperty.set(review.property_id, list);
  }
  return rows.map((row) => toProperty(row, byProperty.get(row.id) ?? []));
}

/** Reads one property with its reviews as the given client sees it. */
export async function readProperty(db: Db, id: string): Promise<Property | null> {
  const { data } = await db.from("properties").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  const [property] = await withReviews(db, [data]);
  return property ?? null;
}

export function toVisit(row: VisitRow): VisitRequest {
  return {
    id: row.id,
    propertyId: row.property_id,
    propertyName: row.property_name,
    ownerId: row.owner_id ?? "",
    tenantId: row.tenant_id ?? "guest-tenant",
    tenantName: row.tenant_name,
    tenantEmail: row.tenant_email,
    visitDate: row.visit_date,
    timeSlot: row.time_slot,
    notes: row.notes,
    status: oneOf(["pending", "approved", "rejected"], row.status, "pending"),
    createdAt: row.created_at,
  };
}

export function toReport(row: ReportRow): PropertyReport {
  return {
    id: row.id,
    propertyId: row.property_id,
    propertyName: row.property_name,
    reason: row.reason,
    details: row.details,
    reportedBy: row.reported_by,
    status: oneOf(["open", "resolved"], row.status, "open"),
    createdAt: row.created_at,
  };
}

export function toRoommate(row: RoommateRow): RoommateProfile {
  return {
    id: row.id,
    displayName: row.display_name,
    age: row.age,
    gender: oneOf(["Male", "Female", "Any"], row.gender, "Any"),
    occupation: row.occupation,
    institutionOrCompany: row.institution_or_company,
    city: row.city,
    preferredLocality: row.preferred_locality,
    maxBudget: row.max_budget,
    roomSharingPreference: oneOf(ROOM_TYPES, row.room_sharing_preference, "Double Sharing"),
    lifestyleTags: stringList(row.lifestyle_tags),
    dietPreference: oneOf(
      ["Vegetarian", "Non-Vegetarian", "Flexible"],
      row.diet_preference,
      "Flexible",
    ),
    sleepSchedule: oneOf(["Early Bird", "Night Owl", "Flexible"], row.sleep_schedule, "Flexible"),
    cleanliness: oneOf(["Very Neat", "Organized", "Relaxed"], row.cleanliness, "Organized"),
    hobbies: stringList(row.hobbies),
    bio: row.bio,
    moveInMonth: row.move_in_month,
    avatarBg: row.avatar_bg ?? undefined,
    isDemo: row.is_demo,
  };
}

export function toRoommateRequest(
  row: RoommateRequestRow,
  viewerId: string | null,
): RoommateConnectionRequest {
  const direction =
    viewerId !== null && row.sender_user_id === viewerId
      ? "sent"
      : viewerId !== null && row.target_user_id === viewerId
        ? "incoming"
        : oneOf(["sent", "incoming"], row.direction, "sent");
  return {
    id: row.id,
    targetProfileId: row.target_profile_id,
    targetName: row.target_name,
    senderProfileId: row.sender_profile_id ?? undefined,
    senderName: row.sender_name,
    senderCollege: row.sender_college ?? undefined,
    senderLocality: row.sender_locality ?? undefined,
    senderBudget: row.sender_budget ?? undefined,
    direction,
    message: row.message,
    status: oneOf(["pending", "accepted", "rejected"], row.status, "pending"),
    createdAt: row.created_at,
  };
}

export function shortId(prefix: string, length = 10): string {
  return `${prefix}-${crypto.randomUUID().slice(0, length)}`;
}
