import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { adminDb, readProperty, resolveRole, toReport } from "@/lib/rental-db.server";
import type { Property, PropertyReport } from "@/types/rental";

type Failure = { ok: false; error: string };
const fail = (error: string): Failure => ({ ok: false, error });
const FORBIDDEN = "Forbidden: insufficient permissions for this action.";

export const verifyProperty = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        id: z.string(),
        status: z.enum(["verified", "rejected", "pending"]),
        notes: z.string().optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }): Promise<{ ok: true; property: Property } | Failure> => {
    if ((await resolveRole(context.supabase, context.userId)) !== "admin") return fail(FORBIDDEN);
    const notes =
      data.notes?.trim() ||
      (data.status === "verified"
        ? "Verified by Smart Rental Finder Admin."
        : "Verification declined by Admin.");
    const { data: updated, error } = await adminDb()
      .from("properties")
      .update({
        verification_status: data.status,
        owner_verified: data.status === "verified",
        ...(data.status === "verified" ? { duplicate_suspected: false } : {}),
        verification_notes: notes,
      })
      .eq("id", data.id)
      .select("id")
      .maybeSingle();
    if (error) return fail("Unable to verify property.");
    if (!updated) return fail("Property not found.");
    const property = await readProperty(context.supabase, data.id);
    if (!property) return fail("Property not found.");
    return { ok: true, property };
  });

/** Approving or rejecting a review also recalculates the listing's rating from approved reviews. */
export const moderateReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ reviewId: z.string(), decision: z.enum(["approved", "rejected"]) }).parse(data),
  )
  .handler(async ({ data, context }): Promise<{ ok: true; propertyId: string } | Failure> => {
    if ((await resolveRole(context.supabase, context.userId)) !== "admin") return fail(FORBIDDEN);
    const admin = adminDb();
    const { data: review, error } = await admin
      .from("reviews")
      .update({ status: data.decision })
      .eq("id", data.reviewId)
      .select("property_id")
      .maybeSingle();
    if (error) return fail("Unable to moderate review.");
    if (!review) return fail("Review not found.");

    const { data: approved } = await admin
      .from("reviews")
      .select("rating")
      .eq("property_id", review.property_id)
      .eq("status", "approved");
    const ratings = (approved ?? []).map((row) => row.rating);
    if (ratings.length > 0) {
      const average =
        Math.round((ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length) * 10) / 10;
      await admin
        .from("properties")
        .update({ rating: average, review_count: ratings.length })
        .eq("id", review.property_id);
    } else {
      await admin.from("properties").update({ review_count: 0 }).eq("id", review.property_id);
    }
    return { ok: true, propertyId: review.property_id };
  });

export const resolveReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ reportId: z.string() }).parse(data))
  .handler(async ({ data, context }): Promise<{ ok: true; report: PropertyReport } | Failure> => {
    if ((await resolveRole(context.supabase, context.userId)) !== "admin") return fail(FORBIDDEN);
    const { data: updated, error } = await adminDb()
      .from("property_reports")
      .update({ status: "resolved" })
      .eq("id", data.reportId)
      .select("*")
      .maybeSingle();
    if (error) return fail("Unable to resolve report.");
    if (!updated) return fail("Report not found.");
    return { ok: true, report: toReport(updated) };
  });
