import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { KeyRound } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { useApp } from "@/context/AppContext";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a New Password — Smart Rental Finder" },
      { name: "description", content: "Choose a new password for your Smart Rental Finder account." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Set a New Password — Smart Rental Finder" },
      {
        property: "og:description",
        content: "Choose a new password for your Smart Rental Finder account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { showToast } = useApp();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  // The emailed link signs the member in; until that lands there is nothing to update.
  const [hasSession, setHasSession] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    const check = async () => {
      const { data } = await supabase.auth.getSession();
      if (active) setHasSession(Boolean(data.session));
    };
    void check();
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setHasSession(Boolean(session));
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setError("");
    setSaving(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (updateError) {
      setError(updateError.message || "Could not save the new password. Please try again.");
      return;
    }
    showToast("Your new password is saved. You are signed in.", "success");
    await navigate({ to: "/profile" });
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-16">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-8">
        <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
          <KeyRound className="w-5 h-5" />
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#0F1E36]">Set a new password</h1>
        {hasSession === false ? (
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            This page opens from the link in your password email. Go to the sign-in page, enter your
            email and choose &ldquo;Forgot password&rdquo; to get a fresh link.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="new-password"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                New password
              </label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label
                htmlFor="confirm-password"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Repeat new password
              </label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            {error && <p className="text-xs text-rose-600">{error}</p>}
            <button
              type="submit"
              disabled={saving || hasSession === null}
              className="w-full py-3 px-4 bg-[#0F1E36] hover:bg-[#162b4d] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              {saving ? "Saving..." : "Save new password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
