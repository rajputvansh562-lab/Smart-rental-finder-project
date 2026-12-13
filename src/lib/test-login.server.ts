import { adminDb } from "@/lib/rental-db.server";

export type TestAccountKind = "tenant" | "owner";

const TEST_ACCOUNTS: Record<
  TestAccountKind,
  { email: string; name: string; role: "student" | "owner" }
> = {
  tenant: { email: "test.tenant@example.com", name: "Test Tenant", role: "student" },
  owner: { email: "test.owner@example.com", name: "Test Owner", role: "owner" },
};

/**
 * Makes sure the shared test account exists and returns a one-time sign-in token for it.
 * Test accounts are ordinary tenant and owner members: there is no test admin.
 */
export async function createTestLoginToken(kind: TestAccountKind): Promise<string | null> {
  const account = TEST_ACCOUNTS[kind];
  const admin = adminDb();

  // Create first so the profile gets its name and role; an existing account is fine.
  const created = await admin.auth.admin.createUser({
    email: account.email,
    email_confirm: true,
    user_metadata: {
      name: account.name,
      role: account.role,
      phone: "+91 98260 00900 (Sample)",
      preferred_city: "Bhopal",
      college_or_company: "MANIT Bhopal",
      monthly_budget: "9500",
    },
  });
  if (created.error && !created.error.message.toLowerCase().includes("already")) {
    console.error("Test account could not be created:", created.error.message);
    return null;
  }

  const { data, error } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: account.email,
  });
  if (error) {
    console.error("Test sign-in link failed:", error.message);
    return null;
  }
  return data.properties.hashed_token;
}
