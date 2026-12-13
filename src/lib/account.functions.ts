import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { adminDb, loadUserProfile, resolveRole } from "@/lib/rental-db.server";
import type { UserProfile } from "@/types/rental";

type Failure = { ok: false; error: string };
const fail = (error: string): Failure => ({ ok: false, error });

function adminPasscode(): string {
  return (process.env["ADMIN_PASSCODE"] ?? "").trim();
}

async function digest(value: string): Promise<Uint8Array> {
  const bytes = new TextEncoder().encode(value);
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}

/** Compares two secrets without leaking where they differ. */
async function secretsMatch(given: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([digest(given), digest(expected)]);
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) {
    difference |= (a[index] ?? 0) ^ (b[index] ?? 0);
  }
  return difference === 0;
}

/** Whether an admin passcode has been set for this app. */
export const getAdminConfigured = createServerFn({ method: "GET" }).handler(() => ({
  adminConfigured: adminPasscode().length > 0,
}));

/**
 * The signed-in member's profile and role. The account whose confirmed email is the
 * configured admin email becomes an admin here.
 */
export const getSessionProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ user: UserProfile | null; adminConfigured: boolean }> => {
    const admin = adminDb();
    const adminConfigured = adminPasscode().length > 0;

    const { data: account } = await admin.auth.admin.getUserById(context.userId);
    const authUser = account.user;
    if (!authUser) return { user: null, adminConfigured };

    const email = (authUser.email ?? "").trim().toLowerCase();
    if (email && authUser.email_confirmed_at) {
      const { data: setting } = await admin
        .from("app_settings")
        .select("value")
        .eq("key", "admin_email")
        .maybeSingle();
      if (setting && setting.value.trim().toLowerCase() === email) {
        await admin
          .from("user_roles")
          .upsert(
            { user_id: context.userId, role: "admin" },
            { onConflict: "user_id,role", ignoreDuplicates: true },
          );
      }
    }

    return { user: await loadUserProfile(context.userId), adminConfigured };
  });

const profilePatch = z.object({
  name: z.string().optional(),
  phone: z.string().optional(),
  preferredCity: z.string().optional(),
  collegeOrCompany: z.string().optional(),
  monthlyBudget: z.number().optional(),
});

export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => profilePatch.parse(data))
  .handler(async ({ data, context }): Promise<{ ok: true; user: UserProfile } | Failure> => {
    const updates: {
      updated_at: string;
      name?: string;
      phone?: string;
      preferred_city?: string;
      college_or_company?: string;
      monthly_budget?: number;
    } = { updated_at: new Date().toISOString() };
    if (data.name && data.name.trim().length >= 2) updates.name = data.name.trim().slice(0, 120);
    if (data.phone !== undefined) updates.phone = data.phone.trim().slice(0, 40);
    if (data.preferredCity?.trim()) updates.preferred_city = data.preferredCity.trim().slice(0, 60);
    if (data.collegeOrCompany !== undefined) {
      updates.college_or_company = data.collegeOrCompany.trim().slice(0, 120);
    }
    if (
      data.monthlyBudget !== undefined &&
      data.monthlyBudget >= 3000 &&
      data.monthlyBudget <= 100000
    ) {
      updates.monthly_budget = Math.round(data.monthlyBudget);
    }

    const { error } = await adminDb().from("profiles").update(updates).eq("id", context.userId);
    if (error) return fail("Failed to update profile.");
    const user = await loadUserProfile(context.userId);
    if (!user) return fail("Failed to update profile.");
    return { ok: true, user };
  });

/**
 * Lets a member choose between the tenant and owner account types, the same choice the
 * sign-up form offers. Admins keep their role.
 */
export const setAccountType = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ role: z.enum(["student", "owner"]) }).parse(data))
  .handler(async ({ data, context }): Promise<{ ok: true; user: UserProfile } | Failure> => {
    const admin = adminDb();
    const current = await resolveRole(context.supabase, context.userId);
    if (current !== "admin" && current !== data.role) {
      const { error } = await admin
        .from("user_roles")
        .upsert(
          { user_id: context.userId, role: data.role },
          { onConflict: "user_id,role", ignoreDuplicates: true },
        );
      if (error) return fail("Unable to update account type.");
      await admin
        .from("user_roles")
        .delete()
        .eq("user_id", context.userId)
        .eq("role", data.role === "owner" ? "student" : "owner");
    }
    const user = await loadUserProfile(context.userId);
    if (!user) return fail("Unable to update account type.");
    return { ok: true, user };
  });

/** Grants the admin role to a signed-in member who knows the admin passcode. */
export const unlockAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ passcode: z.string().max(200) }).parse(data))
  .handler(async ({ data, context }): Promise<{ ok: true; user: UserProfile } | Failure> => {
    const role = await resolveRole(context.supabase, context.userId);
    if (role !== "admin") {
      const expected = adminPasscode();
      if (!expected) {
        return fail("No admin passcode is set. Sign in with the admin email account instead.");
      }
      if (!(await secretsMatch(data.passcode.trim(), expected))) {
        return fail("Invalid admin passcode.");
      }
      const { error } = await adminDb()
        .from("user_roles")
        .upsert(
          { user_id: context.userId, role: "admin" },
          { onConflict: "user_id,role", ignoreDuplicates: true },
        );
      if (error) return fail("Unable to verify admin credentials.");
    }
    const user = await loadUserProfile(context.userId);
    if (!user) return fail("Unable to verify admin credentials.");
    return { ok: true, user };
  });
