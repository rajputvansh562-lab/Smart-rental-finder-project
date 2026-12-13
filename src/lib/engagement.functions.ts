import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  adminDb,
  getOptionalViewer,
  loadUserProfile,
  resolveRole,
  shortId,
  toReport,
  toRoommate,
  toRoommateRequest,
  toUserProfile,
  toVisit,
  withReviews,
  type Db,
} from "@/lib/rental-db.server";
import type {
  Property,
  PropertyReport,
  RoommateConnectionRequest,
  RoommateProfile,
  UserProfile,
  UserRole,
  VisitRequest,
} from "@/types/rental";

type Failure = { ok: false; error: string };
const fail = (error: string): Failure => ({ ok: false, error });

async function readFavorites(db: Db, userId: string): Promise<string[]> {
  const { data } = await db
    .from("favorites")
    .select("property_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  return (data ?? []).map((row) => row.property_id);
}

export interface AdminConsoleData {
  registeredUsers: UserProfile[];
  reports: PropertyReport[];
  properties: Property[];
}

/** Favourites and visit requests for the signed-in member, plus the admin console for admins. */
export const getMyData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(
    async ({
      context,
    }): Promise<{
      favorites: string[];
      visits: VisitRequest[];
      admin: AdminConsoleData | null;
    }> => {
      const db = context.supabase;
      const role = await resolveRole(db, context.userId);
      // Row-level rules limit visits to the ones this member made or received (all for admins).
      const [favorites, visitResult] = await Promise.all([
        readFavorites(db, context.userId),
        db.from("visit_requests").select("*").order("created_at", { ascending: false }),
      ]);
      const visits = (visitResult.data ?? []).map(toVisit);
      if (role !== "admin") return { favorites, visits, admin: null };

      const [profiles, roles, reports, properties] = await Promise.all([
        db.from("profiles").select("*").order("created_at", { ascending: false }),
        db.from("user_roles").select("user_id, role"),
        db.from("property_reports").select("*").order("created_at", { ascending: false }),
        db.from("properties").select("*").order("created_at", { ascending: false }),
      ]);
      const roleByUser = new Map<string, UserRole>();
      for (const row of roles.data ?? []) {
        const known = roleByUser.get(row.user_id);
        if (row.role === "admin" || (row.role === "owner" && known !== "admin") || !known) {
          roleByUser.set(row.user_id, row.role);
        }
      }
      return {
        favorites,
        visits,
        admin: {
          registeredUsers: (profiles.data ?? []).map((row) =>
            toUserProfile(row, roleByUser.get(row.id) ?? "student"),
          ),
          reports: (reports.data ?? []).map(toReport),
          properties: await withReviews(db, properties.data ?? []),
        },
      };
    },
  );

export const toggleFavorite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ propertyId: z.string().min(1) }).parse(data))
  .handler(
    async ({
      data,
      context,
    }): Promise<{ ok: true; favorited: boolean; favorites: string[] } | Failure> => {
      const admin = adminDb();
      const { data: existing } = await admin
        .from("favorites")
        .select("id")
        .eq("user_id", context.userId)
        .eq("property_id", data.propertyId)
        .maybeSingle();

      let favorited = false;
      if (existing) {
        await admin.from("favorites").delete().eq("id", existing.id);
      } else {
        const { error } = await admin
          .from("favorites")
          .insert({ user_id: context.userId, property_id: data.propertyId });
        if (error) return fail("Unable to update favorites.");
        favorited = true;
      }
      return { ok: true, favorited, favorites: await readFavorites(admin, context.userId) };
    },
  );

const visitInput = z.object({
  propertyId: z.string().min(1),
  tenantName: z.string().optional(),
  tenantEmail: z.string().optional(),
  visitDate: z.string(),
  timeSlot: z.string().optional(),
  notes: z.string().optional(),
});

/** Visitors can ask for a visit without an account, as in the original app. */
export const scheduleVisit = createServerFn({ method: "POST" })
  .inputValidator((data) => visitInput.parse(data))
  .handler(async ({ data }): Promise<{ ok: true; visit: VisitRequest } | Failure> => {
    const { viewer } = await getOptionalViewer();
    const admin = adminDb();
    const { data: property } = await admin
      .from("properties")
      .select("id, name, owner_id")
      .eq("id", data.propertyId)
      .maybeSingle();
    if (!property) return fail("Property not found.");

    const member = viewer ? await loadUserProfile(viewer.userId) : null;
    const name = (member?.name || data.tenantName?.trim() || "").slice(0, 120);
    const email = (member?.email || data.tenantEmail?.trim() || "guest.visitor@example.com").slice(
      0,
      200,
    );
    const visitDate = data.visitDate.trim().slice(0, 40);
    if (name.length < 2 || !visitDate) {
      return fail("Visitor name and preferred date are required.");
    }

    const { data: inserted, error } = await admin
      .from("visit_requests")
      .insert({
        id: shortId("vis"),
        property_id: property.id,
        property_name: property.name,
        owner_id: property.owner_id,
        tenant_id: member?.id ?? null,
        tenant_name: name,
        tenant_email: email,
        visit_date: visitDate,
        time_slot: (data.timeSlot?.trim() || "10:00 AM - 12:00 PM").slice(0, 60),
        notes: (data.notes?.trim() ?? "").slice(0, 1000),
        status: "pending",
      })
      .select("*")
      .single();
    if (error) return fail("Unable to schedule property visit.");
    return { ok: true, visit: toVisit(inserted) };
  });

export const updateVisitStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ visitId: z.string(), status: z.enum(["approved", "rejected"]) }).parse(data),
  )
  .handler(async ({ data, context }): Promise<{ ok: true; visit: VisitRequest } | Failure> => {
    const role = await resolveRole(context.supabase, context.userId);
    if (role !== "owner" && role !== "admin") {
      return fail("Forbidden: insufficient permissions for this action.");
    }
    const admin = adminDb();
    const { data: existing } = await admin
      .from("visit_requests")
      .select("id, owner_id")
      .eq("id", data.visitId)
      .maybeSingle();
    if (!existing) return fail("Visit request not found.");
    if (role !== "admin" && existing.owner_id !== context.userId) {
      return fail("You can only manage visit requests for your own properties.");
    }
    const { data: updated, error } = await admin
      .from("visit_requests")
      .update({ status: data.status })
      .eq("id", data.visitId)
      .select("*")
      .single();
    if (error) return fail("Unable to update visit status.");
    return { ok: true, visit: toVisit(updated) };
  });

/**
 * The roommate board is public, but the table is not readable directly: the board is loaded
 * here with the admin client and mapped to card fields only (no account ids).
 * Connection requests are limited to the people involved.
 */
export const listRoommates = createServerFn({ method: "GET" }).handler(
  async (): Promise<{
    roommates: RoommateProfile[];
    myRoommateProfile: RoommateProfile | null;
    connections: RoommateConnectionRequest[];
  }> => {
    const { viewer, db } = await getOptionalViewer();
    const { data: rows } = await adminDb()
      .from("roommates")
      .select("*")
      .order("created_at", { ascending: false });
    const mine = viewer ? (rows ?? []).find((row) => row.user_id === viewer.userId) : undefined;

    let connections: RoommateConnectionRequest[] = [];
    if (viewer) {
      const { data: requests } = await db
        .from("roommate_requests")
        .select("*")
        .or(`sender_user_id.eq.${viewer.userId},target_user_id.eq.${viewer.userId}`)
        .order("created_at", { ascending: false });
      connections = (requests ?? []).map((row) => toRoommateRequest(row, viewer.userId));
    }
    return {
      roommates: (rows ?? []).map(toRoommate),
      myRoommateProfile: mine ? toRoommate(mine) : null,
      connections,
    };
  },
);

const roommateInput = z.object({
  displayName: z.string(),
  age: z.number().optional(),
  gender: z.string().optional(),
  occupation: z.string().optional(),
  institutionOrCompany: z.string(),
  city: z.string(),
  preferredLocality: z.string(),
  maxBudget: z.number(),
  roomSharingPreference: z.string().optional(),
  lifestyleTags: z.array(z.string()).optional(),
  dietPreference: z.string().optional(),
  sleepSchedule: z.string().optional(),
  cleanliness: z.string().optional(),
  hobbies: z.array(z.string()).optional(),
  bio: z.string().optional(),
  moveInMonth: z.string().optional(),
  avatarBg: z.string().optional(),
});

export const saveRoommateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => roommateInput.parse(data))
  .handler(
    async ({ data, context }): Promise<{ ok: true; roommate: RoommateProfile } | Failure> => {
      const displayName = data.displayName.trim();
      const institutionOrCompany = data.institutionOrCompany.trim();
      const city = data.city.trim();
      const preferredLocality = data.preferredLocality.trim();
      if (!displayName || !institutionOrCompany || !city || !preferredLocality) {
        return fail("Display name, college/workplace, city, and locality are required.");
      }
      if (!Number.isFinite(data.maxBudget) || data.maxBudget < 2000 || data.maxBudget > 100000) {
        return fail("Monthly budget must be between ₹2,000 and ₹1,00,000.");
      }

      const payload = {
        user_id: context.userId,
        display_name: displayName,
        age: data.age ?? 21,
        gender: data.gender ?? "Any",
        occupation: data.occupation ?? "Student / Young Professional",
        institution_or_company: institutionOrCompany,
        city,
        preferred_locality: preferredLocality,
        max_budget: Math.round(data.maxBudget),
        room_sharing_preference: data.roomSharingPreference ?? "Double Sharing",
        lifestyle_tags: data.lifestyleTags ?? [],
        diet_preference: data.dietPreference ?? "Flexible",
        sleep_schedule: data.sleepSchedule ?? "Flexible",
        cleanliness: data.cleanliness ?? "Organized",
        hobbies: data.hobbies ?? [],
        bio: data.bio?.trim() || "Looking for a compatible roommate.",
        move_in_month: data.moveInMonth ?? "Flexible",
        avatar_bg: data.avatarBg ?? "from-[#0F1E36] to-sky-700",
        is_demo: false,
      };

      const admin = adminDb();
      const { data: existing } = await admin
        .from("roommates")
        .select("id")
        .eq("user_id", context.userId)
        .maybeSingle();
      const saved = existing
        ? await admin.from("roommates").update(payload).eq("id", existing.id).select("*").single()
        : await admin
            .from("roommates")
            .insert({ id: shortId("rm-user"), ...payload })
            .select("*")
            .single();
      if (saved.error) return fail("Unable to save roommate profile.");
      return { ok: true, roommate: toRoommate(saved.data) };
    },
  );

export const sendRoommateRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ targetProfileId: z.string().min(1), message: z.string() }).parse(data),
  )
  .handler(
    async ({
      data,
      context,
    }): Promise<{ ok: true; request: RoommateConnectionRequest } | Failure> => {
      const message = data.message.trim().slice(0, 1000);
      if (!message) return fail("Target roommate profile and intro message are required.");
      const sender = await loadUserProfile(context.userId);
      if (!sender) return fail("Authentication required. Please sign in.");

      const admin = adminDb();
      const { data: target } = await admin
        .from("roommates")
        .select("*")
        .eq("id", data.targetProfileId)
        .maybeSingle();
      if (!target) return fail("Target roommate profile not found.");
      const { data: mine } = await admin
        .from("roommates")
        .select("*")
        .eq("user_id", context.userId)
        .maybeSingle();

      const { data: inserted, error } = await admin
        .from("roommate_requests")
        .insert({
          id: shortId("rmc"),
          target_profile_id: target.id,
          target_user_id: target.user_id,
          target_name: target.display_name,
          sender_user_id: sender.id,
          sender_profile_id: mine?.id ?? sender.id,
          sender_name: mine?.display_name ?? sender.name,
          sender_college:
            mine?.institution_or_company ?? (sender.collegeOrCompany || "Campus Member"),
          sender_locality: mine?.preferred_locality ?? (sender.preferredCity || "Nearby Area"),
          sender_budget: mine?.max_budget ?? (sender.monthlyBudget || 8500),
          direction: "sent",
          message,
          status: "pending",
        })
        .select("*")
        .single();
      if (error) return fail("Unable to send roommate request.");
      return { ok: true, request: toRoommateRequest(inserted, context.userId) };
    },
  );

export const respondRoommateRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ requestId: z.string(), decision: z.enum(["accepted", "rejected"]) }).parse(data),
  )
  .handler(
    async ({
      data,
      context,
    }): Promise<{ ok: true; request: RoommateConnectionRequest } | Failure> => {
      const admin = adminDb();
      const { data: existing } = await admin
        .from("roommate_requests")
        .select("id, target_user_id")
        .eq("id", data.requestId)
        .maybeSingle();
      if (!existing) return fail("Roommate request not found.");
      const role = await resolveRole(context.supabase, context.userId);
      if (role !== "admin" && existing.target_user_id !== context.userId) {
        return fail("Only the recipient can respond to this roommate request.");
      }
      const { data: updated, error } = await admin
        .from("roommate_requests")
        .update({ status: data.decision })
        .eq("id", data.requestId)
        .select("*")
        .single();
      if (error) return fail("Unable to update roommate request.");
      return { ok: true, request: toRoommateRequest(updated, context.userId) };
    },
  );
