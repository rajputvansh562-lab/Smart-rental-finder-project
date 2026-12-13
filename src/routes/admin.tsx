import { createFileRoute } from '@tanstack/react-router';
import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { AuthLoading } from '@/components/rental/AuthLoading';
import { useApp } from '@/context/AppContext';
import { GoogleLogo } from '@/components/rental/GoogleLogo';
import { formatINR } from '@/utils/distance';

function AdminDashboardPage() {
  const {
    user,
    adminConfigured,
    loginAdminWithPasscode,
    loginWithGoogle,
    properties,
    verifyProperty,
    deleteProperty,
    registeredUsers,
    reports,
    resolveReport,
    visitRequests,
    moderateReview,
    navigate,
    showToast,
    authReady,
  } = useApp();

  const [tab, setTab] = useState<'verifications' | 'reports' | 'reviews' | 'visits'>('verifications');
  const [passcode, setPasscode] = useState('');
  const [verifying, setVerifying] = useState(false);

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      showToast('Please enter the admin passcode.', 'error');
      return;
    }
    setVerifying(true);
    try {
      const ok = await loginAdminWithPasscode(passcode);
      if (ok) setPasscode('');
    } finally {
      setVerifying(false);
    }
  };

  const handleAdminGoogleLogin = async () => {
    setVerifying(true);
    try {
      const signedIn = await loginWithGoogle();
      if (signedIn && signedIn.role !== 'admin') {
        showToast(
          'Signed-in Google account is not an Admin.',
          'info'
        );
      }
    } finally {
      setVerifying(false);
    }
  };

  if (!authReady) return <AuthLoading />;
  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-xs">
          <ShieldCheck className="w-10 h-10 text-sky-700 mx-auto" />
          <h1 className="mt-4 text-2xl font-bold text-[#0F1E36]">
            Admin Moderation & Verification Portal
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            Verify property listings & owners, moderate student reviews, and resolve safety
            reports. Sign in with the admin account
            {adminConfigured ? ', or sign in and enter the admin passcode.' : '.'}
          </p>

          {user && (
            <p className="mt-4 text-xs text-slate-500">
              Signed in as {user.email}. This account is not an admin.
            </p>
          )}

          {user && adminConfigured && (
            <form
              onSubmit={handlePasscodeSubmit}
              className="mt-4 space-y-3 text-left max-w-sm mx-auto"
            >
              <label htmlFor="admin-passcode" className="block text-xs font-semibold text-slate-700">
                Admin Passcode
              </label>
              <input
                id="admin-passcode"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter admin passcode"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:border-sky-600"
              />
              <button
                type="submit"
                disabled={verifying}
                className="w-full py-2.5 px-5 bg-[#0F1E36] hover:bg-[#162b4d] disabled:opacity-60 text-white text-sm font-semibold rounded-xl cursor-pointer"
              >
                {verifying ? 'Verifying...' : 'Unlock Admin Console'}
              </button>
            </form>
          )}

          {!user && (
            <div className="mt-6 flex flex-col gap-3 max-w-sm mx-auto">
              <button
                type="button"
                disabled={verifying}
                onClick={handleAdminGoogleLogin}
                className="w-full py-2.5 px-3 bg-white border border-[#747775] hover:bg-slate-50 disabled:opacity-60 text-[#1F1F1F] text-sm font-medium rounded-xl cursor-pointer inline-flex items-center justify-center gap-2.5"
              >
                <GoogleLogo />
                <span>Continue with Google</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('auth')}
                className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-[#0F1E36] text-sm font-semibold rounded-xl cursor-pointer"
              >
                Sign in with email
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const pendingProperties = properties.filter((p) => p.verificationStatus === 'pending');
  const openReports = reports.filter((r) => r.status === 'open');
  const pendingReviews = properties.flatMap((p) =>
    p.reviews
      .filter((r) => r.status === 'pending')
      .map((r) => ({ property: p, review: r }))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-sky-700">Admin Console · {user.name}</p>
          <h1 className="mt-1 text-3xl font-bold text-[#0F1E36] tracking-tight">
            Platform Trust, Verification & Safety Dashboard
          </h1>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Total Listings</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F1E36] tabular-nums">
            {properties.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Registered Users</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F1E36] tabular-nums">
            {registeredUsers.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Pending Verifications</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600 tabular-nums">
            {pendingProperties.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Open Safety Reports</p>
          <p className="mt-1 text-2xl font-extrabold text-rose-600 tabular-nums">
            {openReports.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Visit Requests</p>
          <p className="mt-1 text-2xl font-extrabold text-sky-700 tabular-nums">
            {visitRequests.length}
          </p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200 w-fit">
        <button
          type="button"
          onClick={() => setTab('verifications')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            tab === 'verifications' ? 'bg-white text-[#0F1E36] shadow-sm' : 'text-slate-600'
          }`}
        >
          Verification Queue ({pendingProperties.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('reports')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            tab === 'reports' ? 'bg-white text-[#0F1E36] shadow-sm' : 'text-slate-600'
          }`}
        >
          Reported Listings ({openReports.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('reviews')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            tab === 'reviews' ? 'bg-white text-[#0F1E36] shadow-sm' : 'text-slate-600'
          }`}
        >
          Review Moderation ({pendingReviews.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('visits')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            tab === 'visits' ? 'bg-white text-[#0F1E36] shadow-sm' : 'text-slate-600'
          }`}
        >
          Visits & Users
        </button>
      </div>

      {/* Tab 1: Verification Queue */}
      {tab === 'verifications' && (
        <div className="space-y-4">
          {properties.map((p) => (
            <div
              key={p.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      p.verificationStatus === 'verified'
                        ? 'text-emerald-700'
                        : p.verificationStatus === 'pending'
                          ? 'text-amber-700'
                          : 'text-rose-700'
                    }`}
                  >
                    {p.verificationStatus === 'verified'
                      ? 'Verified Property & Owner'
                      : p.verificationStatus === 'pending'
                        ? 'Pending Verification'
                        : 'Rejected / Unverified'}
                  </span>
                  {p.duplicateSuspected && (
                    <span className="text-rose-700 font-semibold inline-flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Possible Duplicate Flagged
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold text-[#0F1E36]">{p.name}</h3>
                <p className="text-xs text-slate-600">
                  {p.address} · Owner: <strong>{p.ownerName}</strong> ({p.ownerEmail}) ·{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    {formatINR(p.monthlyRent)}/mo
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate('property', p.id)}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
                >
                  Inspect
                </button>
                <button
                  type="button"
                  onClick={() => verifyProperty(p.id, 'verified')}
                  className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verify</span>
                </button>
                <button
                  type="button"
                  onClick={() => verifyProperty(p.id, 'rejected')}
                  className="px-3 py-1.5 text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Reported Listings */}
      {tab === 'reports' && (
        <div className="space-y-4">
          {reports.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-600">
              No safety or scam reports on file.
            </div>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <ShieldAlert
                      className={`w-4 h-4 ${
                        rep.status === 'open' ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    />
                    <span className="font-bold text-[#0F1E36]">{rep.reason}</span>
                    <span className="text-slate-400">·</span>
                    <span
                      className={`font-semibold ${
                        rep.status === 'open' ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {rep.status === 'open' ? 'Open Alert' : 'Resolved'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-800">{rep.propertyName}</p>
                  <p className="text-xs text-slate-600">
                    {rep.details} (Reported by: {rep.reportedBy})
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate('property', rep.propertyId)}
                    className="px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                  >
                    View Listing
                  </button>
                  {rep.status === 'open' && (
                    <button
                      type="button"
                      onClick={() => resolveReport(rep.id)}
                      className="px-3 py-1.5 text-xs font-semibold bg-[#0F1E36] text-white rounded-lg cursor-pointer"
                    >
                      Mark Resolved
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      void deleteProperty(rep.propertyId);
                      void resolveReport(rep.id);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Listing</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Review Moderation */}
      {tab === 'reviews' && (
        <div className="space-y-4">
          {pendingReviews.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-600">
              All student reviews have been moderated. New reviews submitted by authenticated users
              will appear here for approval.
            </div>
          ) : (
            pendingReviews.map(({ property, review }) => (
              <div
                key={review.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-sky-700">
                    {property.name} ({property.city})
                  </p>
                  <p className="text-sm font-bold text-[#0F1E36]">
                    {review.author} · Overall {review.rating.toFixed(1)}/5
                  </p>
                  <p className="text-xs text-slate-600">{review.comment}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => moderateReview(property.id, review.id, 'approved')}
                    className="px-3.5 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => moderateReview(property.id, review.id, 'rejected')}
                    className="px-3.5 py-1.5 text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded-lg cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Visits & Users */}
      {tab === 'visits' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#0F1E36] flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-sky-700" />
              <span>All Visit Requests ({visitRequests.length})</span>
            </h2>
            {visitRequests.map((v) => (
              <div key={v.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                <div className="flex justify-between font-bold text-[#0F1E36]">
                  <span>{v.propertyName}</span>
                  <span
                    className={
                      v.status === 'approved'
                        ? 'text-emerald-700'
                        : v.status === 'rejected'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                    }
                  >
                    {v.status.toUpperCase()}
                  </span>
                </div>
                <p className="text-slate-600 mt-1">
                  Tenant: {v.tenantName} · {v.visitDate} ({v.timeSlot})
                </p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#0F1E36] flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-700" />
              <span>Registered Users ({registeredUsers.length})</span>
            </h2>
            {registeredUsers.map((u) => (
              <div key={u.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                <div className="flex justify-between font-bold text-[#0F1E36]">
                  <span>{u.name}</span>
                  <span className="text-sky-700">{u.role.toUpperCase()}</span>
                </div>
                <p className="text-slate-600 mt-0.5">
                  {u.email} · {u.preferredCity}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export const Route = createFileRoute('/admin')({
  head: () => ({
    meta: [
      { title: 'Admin Console — Smart Rental Finder' },
      { name: 'description', content: 'Verify listings, moderate reviews and resolve reports.' },
      { property: 'og:title', content: 'Admin Console — Smart Rental Finder' },
      { property: 'og:description', content: 'Verify listings, moderate reviews and resolve reports.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: AdminDashboardPage,
});
