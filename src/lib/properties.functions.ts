import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { IMG_PG_STUDIO } from "@/data/rentalData";
import {
  adminDb,
  getOptionalViewer,
  loadUserProfile,
  readProperty,
  resolveRole,
  shortId,
  toReport,
  toReview,
  withReviews,
} from "@/lib/rental-db.server";
import { filterAndSortProperties } from "@/lib/property-filters";
import type { Property, PropertyReport, PropertyReview } from "@/types/rental";
import { stringList } from "@/types/rental-values";

type Failure = { ok: false; error: string };
const fail = (error: string): Failure => ({ ok: false, error });

const filterSchema = z
  .object({
    city: z.string().optional(),
    locality: z.string().optional(),
    q: z.string().optional(),
    minBudget: z.number().optional(),
    maxBudget: z.number().optional(),
    propertyTypes: z.array(z.string()).optional(),
    roomTypes: z.array(z.string()).optional(),
    gender: z.string().optional(),
    facilities: z.array(z.string()).optional(),
    verifiedOnly: z.boolean().optional(),
    maxDistanceKm: z.number().nullable().optional(),
    destLat: z.number().optional(),
    destLng: z.number().optional(),
    sortBy: z.string().optional(),
  })
  .optional();

/** Listings the caller may see: verified ones, plus their own, plus everything for admins. */
export const listProperties = createServerFn({ method: "POST" })
  .inputValidator((data) => filterSchema.parse(data))
  .handler(async ({ data }): Promise<{ properties: Property[] }> => {
    const { db } = await getOptionalViewer();
    const { data: rows, error } = await db
      .from("properties")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      console.error("listProperties failed", error.message);
      return { properties: [] };
    }
    const filtered = filterAndSortProperties(rows, data ?? {});
    return { properties: await withReviews(db, filtered) };
  });

const propertyInput = z.object({
  name: z.string(),
  city: z.string(),
  locality: z.string(),
  address: z.string(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  monthlyRent: z.number(),
  securityDeposit: z.number().optional(),
  propertyType: z.string().optional(),
  roomTypes: z.array(z.string()).optional(),
  genderAllowed: z.string().optional(),
  foodIncluded: z.boolean().optional(),
  foodDetails: z.string().optional(),
  facilities: z.array(z.string()).optional(),
  images: z.array(z.string()).optional(),
  ownerName: z.string().optional(),
  ownerPhone: z.string().optional(),
  ownerWhatsapp: z.string().optional(),
  ownerEmail: z.string().optional(),
  availability: z.string().optional(),
  availableBeds: z.number().optional(),
  nearbyHub: z.string().optional(),
  description: z.string(),
  houseRules: z.array(z.string()).optional(),
  securityDetails: z.string().optional(),
});

export const createProperty = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => propertyInput.parse(data))
  .handler(
    async ({
      data,
      context,
    }): Promise<{ ok: true; property: Property; duplicateFound: boolean } | Failure> => {
      const role = await resolveRole(context.supabase, context.userId);
      if (role !== "owner" && role !== "admin") {
        return fail("Forbidden: insufficient permissions for this action.");
      }
      const owner = await loadUserProfile(context.userId);
      if (!owner) return fail("Authentication required.");

      const name = data.name.trim();
      const city = data.city.trim();
      const locality = data.locality.trim();
      const address = data.address.trim();
      const description = data.description.trim();
      const roomTypes = data.roomTypes ?? [];
      const facilities = data.facilities ?? [];
      const images = data.images ?? [];
      const monthlyRent = data.monthlyRent;
      const securityDeposit = data.securityDeposit ?? monthlyRent;

      if (name.length < 3 || !city || !locality || address.length < 8) {
        return fail("Property name, city, locality, and full address are required.");
      }
      if (!Number.isFinite(monthlyRent) || monthlyRent < 2000 || monthlyRent > 100000) {
        return fail("Monthly rent must be between ₹2,000 and ₹1,00,000.");
      }
      if (roomTypes.length === 0 || description.length < 15) {
        return fail("Select room options and enter a description (min 15 chars).");
      }

      const admin = adminDb();
      const { data: existingInCity } = await admin
        .from("properties")
        .select("name, address")
        .ilike("city", city);
      const duplicateFound = (existingInCity ?? []).some(
        (existing) =>
          existing.name.trim().toLowerCase() === name.toLowerCase() ||
          existing.address.trim().toLowerCase() === address.toLowerCase(),
      );

      const id = shortId("prop-custom");
      const { error } = await admin.from("properties").insert({
        id,
        owner_id: owner.id,
        name,
        city,
        locality,
        address,
        lat: data.lat ?? 23.2325,
        lng: data.lng ?? 77.4344,
        monthly_rent: Math.round(monthlyRent),
        security_deposit:
          Number.isFinite(securityDeposit) && securityDeposit >= 0
            ? Math.round(securityDeposit)
            : Math.round(monthlyRent),
        property_type: data.propertyType ?? "PG",
        room_types: roomTypes,
        gender_allowed: data.genderAllowed ?? "Co-Living / Any",
        food_included: data.foodIncluded ?? facilities.includes("Food Included"),
        food_details: data.foodDetails?.trim() ?? "",
        facilities,
        images: images.length > 0 ? images : [IMG_PG_STUDIO],
        owner_name: data.ownerName?.trim() || owner.name,
        owner_phone: data.ownerPhone?.trim() || owner.phone || "+91 98260 00888 (Sample)",
        owner_whatsapp: data.ownerWhatsapp?.trim() || "919826000888",
        owner_email: data.ownerEmail?.trim() || owner.email,
        owner_verified: false,
        verification_status: "pending",
        verification_notes: duplicateFound
          ? "Flagged for duplicate check — awaiting admin verification."
          : "Submitted by owner — awaiting admin verification.",
        duplicate_suspected: duplicateFound,
        rating: 4.5,
        review_count: 0,
        availability: data.availability ?? "Available",
        available_beds: Math.max(0, Math.round(data.availableBeds ?? 3)),
        nearby_hub: data.nearbyHub?.trim() || `${city} Center`,
        description,
        house_rules: data.houseRules ?? [
          "Valid student or employment ID required at check-in",
          "1-month prior move-out notice",
        ],
        security_details:
          data.securityDetails ?? "CCTV at building entrance and verified caretaker support.",
        featured: false,
      });
      if (error) {
        console.error("createProperty failed", error.message);
        return fail("Unable to publish property.");
      }

      if (duplicateFound) {
        await admin.from("property_reports").insert({
          id: shortId("rep-dup"),
          property_id: id,
          property_name: name,
          reason: "Automated Duplicate Listing Detection",
          details: `Potential duplicate detected matching existing name or address in ${city}.`,
          reported_by: "Automated Safety Check",
          status: "open",
        });
      }

      const property = await readProperty(context.supabase, id);
      if (!property) return fail("Unable to publish property.");
      return { ok: true, property, duplicateFound };
    },
  );

const propertyPatch = z.object({
  id: z.string(),
  patch: propertyInput.partial(),
});

export const updateProperty = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => propertyPatch.parse(data))
  .handler(async ({ data, context }): Promise<{ ok: true; property: Property } | Failure> => {
    const role = await resolveRole(context.supabase, context.userId);
    if (role !== "owner" && role !== "admin") {
      return fail("Forbidden: insufficient permissions for this action.");
    }
    const admin = adminDb();
    const { data: existing } = await admin
      .from("properties")
      .select("id, owner_id")
      .eq("id", data.id)
      .maybeSingle();
    if (!existing) return fail("Property not found.");
    if (role !== "admin" && existing.owner_id !== context.userId) {
      return fail("You can only edit your own property listings.");
    }

    const body = data.patch;
    const updates: {
      name?: string;
      city?: string;
      locality?: string;
      address?: string;
      lat?: number;
      lng?: number;
      monthly_rent?: number;
      security_deposit?: number;
      property_type?: string;
      gender_allowed?: string;
      room_types?: string[];
      facilities?: string[];
      food_included?: boolean;
      food_details?: string;
      availability?: string;
      available_beds?: number;
      nearby_hub?: string;
      description?: string;
      owner_name?: string;
      owner_phone?: string;
      owner_email?: string;
      images?: string[];
    } = {};
    if (body.name && body.name.trim().length >= 3) updates.name = body.name.trim();
    if (body.city?.trim()) updates.city = body.city.trim();
    if (body.locality?.trim()) updates.locality = body.locality.trim();
    if (body.address?.trim()) updates.address = body.address.trim();
    if (body.lat !== undefined && Number.isFinite(body.lat)) updates.lat = body.lat;
    if (body.lng !== undefined && Number.isFinite(body.lng)) updates.lng = body.lng;
    if (body.monthlyRent !== undefined && body.monthlyRent >= 2000 && body.monthlyRent <= 100000) {
      updates.monthly_rent = Math.round(body.monthlyRent);
    }
    if (body.securityDeposit !== undefined && body.securityDeposit >= 0) {
      updates.security_deposit = Math.round(body.securityDeposit);
    }
    if (body.propertyType) updates.property_type = body.propertyType;
    if (body.genderAllowed) updates.gender_allowed = body.genderAllowed;
    if (body.roomTypes) updates.room_types = stringList(body.roomTypes);
    if (body.facilities) {
      updates.facilities = stringList(body.facilities);
      updates.food_included = body.facilities.includes("Food Included");
    }
    if (body.foodIncluded !== undefined) updates.food_included = body.foodIncluded;
    if (body.foodDetails !== undefined) updates.food_details = body.foodDetails.trim();
    if (body.availability) updates.availability = body.availability;
    if (body.availableBeds !== undefined && body.availableBeds >= 0) {
      updates.available_beds = Math.round(body.availableBeds);
    }
    if (body.nearbyHub?.trim()) updates.nearby_hub = body.nearbyHub.trim();
    if (body.description?.trim()) updates.description = body.description.trim();
    if (body.ownerName?.trim()) updates.owner_name = body.ownerName.trim();
    if (body.ownerPhone?.trim()) updates.owner_phone = body.ownerPhone.trim();
    if (body.ownerEmail?.trim()) updates.owner_email = body.ownerEmail.trim();
    if (body.images) updates.images = stringList(body.images);

    if (Object.keys(updates).length > 0) {
      const { error } = await admin.from("properties").update(updates).eq("id", data.id);
      if (error) {
        console.error("updateProperty failed", error.message);
        return fail("Failed to update property.");
      }
    }
    const property = await readProperty(context.supabase, data.id);
    if (!property) return fail("Failed to update property.");
    return { ok: true, property };
  });

export const deleteProperty = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string() }).parse(data))
  .handler(async ({ data, context }): Promise<{ ok: true } | Failure> => {
    const role = await resolveRole(context.supabase, context.userId);
    if (role !== "owner" && role !== "admin") {
      return fail("Forbidden: insufficient permissions for this action.");
    }
    const admin = adminDb();
    const { data: existing } = await admin
      .from("properties")
      .select("id, owner_id")
      .eq("id", data.id)
      .maybeSingle();
    if (!existing) return fail("Property not found.");
    if (role !== "admin" && existing.owner_id !== context.userId) {
      return fail("You can only delete your own property listings.");
    }
    const { error } = await admin.from("properties").delete().eq("id", data.id);
    if (error) return fail("Failed to delete property.");
    return { ok: true };
  });

const reviewInput = z.object({
  propertyId: z.string(),
  rating: z.number(),
  comment: z.string(),
  role: z.string().optional(),
  categories: z
    .object({
      cleanliness: z.number(),
      food: z.number(),
      facilities: z.number(),
      ownerBehaviour: z.number(),
      overall: z.number(),
    })
    .optional(),
});

/** Reviews start as pending and appear publicly only after an admin approves them. */
export const addPropertyReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => reviewInput.parse(data))
  .handler(async ({ data, context }): Promise<{ ok: true; review: PropertyReview } | Failure> => {
    const author = await loadUserProfile(context.userId);
    if (!author) return fail("Authentication required. Please sign in.");
    const admin = adminDb();
    const { data: property } = await admin
      .from("properties")
      .select("id")
      .eq("id", data.propertyId)
      .maybeSingle();
    if (!property) return fail("Property not found.");

    const comment = data.comment.trim();
    if (
      comment.length < 10 ||
      !Number.isFinite(data.rating) ||
      data.rating < 1 ||
      data.rating > 5
    ) {
      return fail("Rating (1–5) and comment (min 10 chars) are required.");
    }

    const { data: inserted, error } = await admin
      .from("reviews")
      .insert({
        id: shortId("rev"),
        property_id: data.propertyId,
        author_id: author.id,
        author: author.name,
        role: data.role?.trim() || author.collegeOrCompany || "Verified Student",
        rating: data.rating,
        categories: data.categories ?? null,
        comment,
        date: new Date().toISOString().slice(0, 10),
        status: "pending",
      })
      .select("*")
      .single();
    if (error) return fail("Unable to submit review.");
    return { ok: true, review: toReview(inserted) };
  });

const reportInput = z.object({
  propertyId: z.string(),
  reason: z.string().optional(),
  details: z.string(),
  reportedBy: z.string().optional(),
});

/** Anyone may flag a listing; only admins can read the reports. */
export const reportProperty = createServerFn({ method: "POST" })
  .inputValidator((data) => reportInput.parse(data))
  .handler(async ({ data }): Promise<{ ok: true; report: PropertyReport } | Failure> => {
    const { viewer } = await getOptionalViewer();
    const admin = adminDb();
    const { data: property } = await admin
      .from("properties")
      .select("id, name")
      .eq("id", data.propertyId)
      .maybeSingle();
    if (!property) return fail("Property not found.");

    const details = data.details.trim().slice(0, 2000);
    if (details.length < 10) return fail("Please provide at least 10 characters of details.");
    const reporter = viewer ? await loadUserProfile(viewer.userId) : null;

    const { data: inserted, error } = await admin
      .from("property_reports")
      .insert({
        id: shortId("rep"),
        property_id: property.id,
        property_name: property.name,
        reason: data.reason?.trim().slice(0, 200) || "Listing Concern",
        details,
        reported_by: reporter?.name || data.reportedBy?.trim().slice(0, 120) || "Anonymous Visitor",
        status: "open",
      })
      .select("*")
      .single();
    if (error) return fail("Unable to submit listing report.");
    return { ok: true, report: toReport(inserted) };
  });

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const imageInput = z.object({
  filename: z.string(),
  mimeType: z.string(),
  dataBase64: z.string(),
});

/** Owners and admins add listing photos; files are served back through /api/property-images. */
export const uploadPropertyImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => imageInput.parse(data))
  .handler(async ({ data, context }): Promise<{ ok: true; url: string } | Failure> => {
    const role = await resolveRole(context.supabase, context.userId);
    if (role !== "owner" && role !== "admin") {
      return fail("Forbidden: insufficient permissions for this action.");
    }

    let mime = data.mimeType.toLowerCase();
    let base64 = data.dataBase64.trim();
    const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/.exec(base64);
    if (match?.[1] && match[2]) {
      mime = match[1].toLowerCase();
      base64 = match[2];
    }
    if (!ALLOWED_IMAGE_TYPES.includes(mime)) {
      return fail("Unsupported image type. Use JPG, PNG, WebP, or GIF.");
    }

    let bytes: Uint8Array;
    try {
      bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    } catch {
      return fail("Image could not be read.");
    }
    if (bytes.length === 0 || bytes.length > 1.6 * 1024 * 1024) {
      return fail("Image size must be under 1.5MB.");
    }

    const safeName = data.filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 64) || "property.jpg";
    const objectPath = `${context.userId}/${shortId("img", 12)}-${safeName}`;
    const { error } = await adminDb()
      .storage.from("property-images")
      .upload(objectPath, bytes, { contentType: mime, upsert: false });
    if (error) {
      console.error("uploadPropertyImage failed", error.message);
      return fail("Failed to store property image.");
    }
    return { ok: true, url: `/api/property-images/${objectPath}` };
  });
