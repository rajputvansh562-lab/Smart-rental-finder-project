import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useRef, useState } from "react";

import type { AppContextValue, ShowToast } from "@/context/app-context-types";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import {
  getAdminConfigured,
  getSessionProfile,
  setAccountType,
  startTestLogin,
  unlockAdmin,
  updateProfile,
} from "@/lib/account.functions";
import type { UserProfile } from "@/types/rental";

const REQUESTED_ROLE_KEY = "srf_requested_role";

type SessionApi = Pick<
  AppContextValue,
  | "user"
  | "authReady"
  | "adminConfigured"
  | "loginWithEmail"
  | "loginWithGoogle"
  | "loginAsTestAccount"
  | "loginAdminWithPasscode"
  | "registerUser"
  | "requestPasswordReset"
  | "becomeOwner"
  | "updateUserProfile"
  | "logout"
> & {
  /** The signed-in member, once the first session check has finished. */
  waitForUser: () => Promise<UserProfile | null>;
};

/**
 * Owns the signed-in member. `onUserChange` runs whenever the member changes so the
 * caller can reload what that member is allowed to see.
 */
export function useSession(
  showToast: ShowToast,
  onUserChange: (user: UserProfile | null) => Promise<void>,
): SessionApi {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [adminConfigured, setAdminConfigured] = useState(false);

  const fetchProfile = useServerFn(getSessionProfile);
  const fetchAdminConfigured = useServerFn(getAdminConfigured);
  const chooseAccountType = useServerFn(setAccountType);
  const unlockAdminFn = useServerFn(unlockAdmin);
  const startTestLoginFn = useServerFn(startTestLogin);
  const saveProfile = useServerFn(updateProfile);

  const loadedUserId = useRef<string | null>(null);
  const currentUser = useRef<UserProfile | null>(null);
  const startup = useRef<Promise<void> | null>(null);
  const applyUser = useCallback((next: UserProfile | null) => {
    currentUser.current = next;
    setUser(next);
  }, []);
  const pending = useRef<Promise<UserProfile | null> | null>(null);
  const onUserChangeRef = useRef(onUserChange);
  useEffect(() => {
    onUserChangeRef.current = onUserChange;
  }, [onUserChange]);

  /** Loads the signed-in member's profile once per sign-in, however many callers ask. */
  const hydrate = useCallback((): Promise<UserProfile | null> => {
    if (pending.current) return pending.current;
    const run = async (): Promise<UserProfile | null> => {
      try {
        const result = await fetchProfile();
        setAdminConfigured(result.adminConfigured);
        let profile = result.user;
        if (profile && sessionStorage.getItem(REQUESTED_ROLE_KEY) === "owner") {
          sessionStorage.removeItem(REQUESTED_ROLE_KEY);
          if (profile.role === "student") {
            const changed = await chooseAccountType({ data: { role: "owner" } });
            if (changed.ok) profile = changed.user;
          }
        }
        loadedUserId.current = profile?.id ?? null;
        applyUser(profile);
        await onUserChangeRef.current(profile);
        return profile;
      } catch {
        return null;
      } finally {
        pending.current = null;
        setAuthReady(true);
      }
    };
    pending.current = run();
    return pending.current;
  }, [fetchProfile, chooseAccountType, applyUser]);

  useEffect(() => {
    let active = true;
    const start = async () => {
      const [{ data }, configured] = await Promise.all([
        supabase.auth.getSession(),
        fetchAdminConfigured().catch(() => ({ adminConfigured: false })),
      ]);
      if (!active) return;
      setAdminConfigured(configured.adminConfigured);
      if (data.session) await hydrate();
      else setAuthReady(true);
    };
    startup.current = start();

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        if (loadedUserId.current === null) return;
        loadedUserId.current = null;
        applyUser(null);
        void onUserChangeRef.current(null);
        return;
      }
      if (event !== "SIGNED_IN" && event !== "USER_UPDATED") return;
      // The same member signing in again (tab refocus) needs no reload.
      if (event === "SIGNED_IN" && session?.user.id === loadedUserId.current) return;
      // Deferred: calling the backend inside this callback can stall the sign-in.
      setTimeout(() => void hydrate(), 0);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [hydrate, fetchAdminConfigured, applyUser]);

  const waitForUser = useCallback(async () => {
    await startup.current;
    if (pending.current) await pending.current;
    return currentUser.current;
  }, []);

  const loginWithEmail: SessionApi["loginWithEmail"] = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      showToast(
        error.message.toLowerCase().includes("confirm")
          ? "Please confirm your email first — check your inbox for the link."
          : "Invalid email or password.",
        "error",
      );
      return false;
    }
    const profile = await hydrate();
    if (!profile) {
      showToast("Signed in, but your profile could not be loaded. Please retry.", "error");
      return false;
    }
    showToast(`Welcome back, ${profile.name}!`, "success");
    return true;
  };

  const loginAsTestAccount: SessionApi["loginAsTestAccount"] = async (kind) => {
    const started = await startTestLoginFn({ data: { kind } }).catch(() => null);
    if (!started?.ok) {
      showToast("Test sign-in is unavailable right now. Please try again.", "error");
      return false;
    }
    const { error } = await supabase.auth.verifyOtp({
      token_hash: started.tokenHash,
      type: "magiclink",
    });
    const profile = error ? null : await hydrate();
    if (!profile) {
      showToast("Test sign-in did not complete. Please try again.", "error");
      return false;
    }
    showToast(`Signed in as ${profile.name} (test account).`, "success");
    return true;
  };

  const loginWithGoogle: SessionApi["loginWithGoogle"] = async (requestedRole = "student") => {
    if (requestedRole === "owner") sessionStorage.setItem(REQUESTED_ROLE_KEY, "owner");
    else sessionStorage.removeItem(REQUESTED_ROLE_KEY);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      showToast("Google sign-in did not complete. Please try again.", "info");
      return null;
    }
    if (result.redirected) return null;
    const profile = await hydrate();
    if (profile) {
      showToast(`Signed in with Google as ${profile.name} (${profile.role}).`, "success");
    }
    return profile;
  };

  const registerUser: SessionApi["registerUser"] = async (profile) => {
    const { data, error } = await supabase.auth.signUp({
      email: profile.email,
      password: profile.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          name: profile.name,
          role: profile.role === "owner" ? "owner" : "student",
          phone: profile.phone,
          preferred_city: profile.preferredCity,
          college_or_company: profile.collegeOrCompany,
          monthly_budget: String(Math.round(profile.monthlyBudget)),
        },
      },
    });
    if (error) {
      showToast(
        error.message.toLowerCase().includes("already")
          ? "An account with this email already exists. Please sign in."
          : error.message || "Registration failed.",
        "error",
      );
      return false;
    }
    if (!data.session) {
      showToast(
        "Almost there! Check your email and open the confirmation link to activate your account.",
        "success",
      );
      return false;
    }
    const loaded = await hydrate();
    if (loaded) showToast(`Welcome, ${loaded.name}! Your account is saved.`, "success");
    return Boolean(loaded);
  };

  const requestPasswordReset: SessionApi["requestPasswordReset"] = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      showToast("Could not send the reset email. Please try again.", "error");
      return false;
    }
    showToast(
      "If that email has an account, a link to set a new password is on its way.",
      "success",
    );
    return true;
  };

  const becomeOwner: SessionApi["becomeOwner"] = async () => {
    try {
      const result = await chooseAccountType({ data: { role: "owner" } });
      if (!result.ok) {
        showToast(result.error, "error");
        return false;
      }
      applyUser(result.user);
      await onUserChangeRef.current(result.user);
      showToast("Your account can now publish property listings.", "success");
      return true;
    } catch {
      showToast("Network error updating your account.", "error");
      return false;
    }
  };

  const loginAdminWithPasscode: SessionApi["loginAdminWithPasscode"] = async (passcode) => {
    if (!user) {
      showToast("Sign in to your account first, then enter the admin passcode.", "info");
      return false;
    }
    try {
      const result = await unlockAdminFn({ data: { passcode } });
      if (!result.ok) {
        showToast(result.error, "error");
        return false;
      }
      applyUser(result.user);
      await onUserChangeRef.current(result.user);
      showToast(`Admin console unlocked for ${result.user.name}.`, "success");
      return true;
    } catch {
      showToast("Network error verifying admin passcode.", "error");
      return false;
    }
  };

  const updateUserProfile: SessionApi["updateUserProfile"] = async (patch) => {
    try {
      const result = await saveProfile({
        data: {
          ...(patch.name !== undefined ? { name: patch.name } : {}),
          ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
          ...(patch.preferredCity !== undefined ? { preferredCity: patch.preferredCity } : {}),
          ...(patch.collegeOrCompany !== undefined
            ? { collegeOrCompany: patch.collegeOrCompany }
            : {}),
          ...(patch.monthlyBudget !== undefined ? { monthlyBudget: patch.monthlyBudget } : {}),
        },
      });
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      applyUser(result.user);
      showToast("Profile preferences saved.", "success");
    } catch {
      showToast("Network error updating profile.", "error");
    }
  };

  const logout: SessionApi["logout"] = async () => {
    loadedUserId.current = null;
    await supabase.auth.signOut();
    applyUser(null);
    await onUserChangeRef.current(null);
    showToast("You have been signed out.", "info");
  };

  return {
    user,
    authReady,
    adminConfigured,
    loginWithEmail,
    loginWithGoogle,
    loginAsTestAccount,
    loginAdminWithPasscode,
    registerUser,
    requestPasswordReset,
    becomeOwner,
    updateUserProfile,
    logout,
    waitForUser,
  };
}
