import { createFileRoute } from '@tanstack/react-router';
import React, { useState } from 'react';
import { LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { GoogleLogo } from '@/components/rental/GoogleLogo';
import { useApp } from '@/context/AppContext';
import { SUPPORTED_CITIES } from '@/data/rentalData';
import type { UserRole } from '@/types/rental';

function AuthPage() {
  const {
    loginWithEmail,
    loginWithGoogle,
    loginAsTestAccount,
    registerUser,
    requestPasswordReset,
    navigate,
    showToast,
  } = useApp();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<UserRole>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('+91 98260 00900 (Sample)');
  const [preferredCity, setPreferredCity] = useState('Bhopal');
  const [collegeOrCompany, setCollegeOrCompany] = useState('MANIT Bhopal');
  const [monthlyBudget, setMonthlyBudget] = useState(9500);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors['email'] = 'Please enter a valid email address.';
    }
    if (mode === 'register' && password.length < 6) {
      nextErrors['password'] = 'Password must be at least 6 characters.';
    } else if (!password) {
      nextErrors['password'] = 'Please enter your password.';
    }
    if (mode === 'register') {
      if (name.trim().length < 2) {
        nextErrors['name'] = 'Please enter your full name (at least 2 characters).';
      }
      if (monthlyBudget < 3000 || monthlyBudget > 100000) {
        nextErrors['monthlyBudget'] = 'Monthly budget must be between ₹3,000 and ₹1,00,000.';
      }
      const digits = phone.replace(/\D/g, '');
      if (phone.trim() && digits.length < 8) {
        nextErrors['phone'] = 'Enter a valid phone number or leave blank.';
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      showToast('Please fix the highlighted fields before continuing.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        const ok = await registerUser({
          name: name.trim(),
          email: trimmedEmail,
          password,
          role,
          phone: phone.trim(),
          preferredCity,
          collegeOrCompany: collegeOrCompany.trim() || preferredCity,
          monthlyBudget,
        });
        if (ok) {
          navigate(role === 'owner' ? 'owner' : 'profile');
        }
      } else {
        const ok = await loginWithEmail(trimmedEmail, password);
        if (ok) {
          navigate(role === 'owner' ? 'owner' : 'profile');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrors({ email: 'Enter your email address above, then choose this link again.' });
      return;
    }
    await requestPasswordReset(trimmedEmail);
  };

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    try {
      const signedIn = await loginWithGoogle(role === 'owner' ? 'owner' : 'student');
      if (signedIn) {
        navigate(
          signedIn.role === 'admin'
            ? 'admin'
            : signedIn.role === 'owner'
              ? 'owner'
              : 'profile'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleTestLogin = async (kind: 'tenant' | 'owner') => {
    setSubmitting(true);
    try {
      const ok = await loginAsTestAccount(kind);
      if (ok) navigate(kind === 'owner' ? 'owner' : 'profile');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        {/* Left Info & Instant Demo Column */}
        <div className="md:col-span-5 bg-[#0F1E36] text-white p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-sky-300">Smart Rental Finder Account</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">
              {mode === 'login' ? 'Welcome Back' : 'Create Your Account'}
            </h1>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Save favorite stays, sync your comparison shortlist, get personalized AI matches,
              or publish rental listings as an owner.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-700/80 space-y-2.5">
            <p className="text-xs font-semibold text-sky-200">Try it with a test account</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleTestLogin('tenant')}
                className="py-2.5 px-3 bg-white/10 hover:bg-white/20 disabled:opacity-60 border border-white/20 text-white text-xs font-bold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Test Tenant</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleTestLogin('owner')}
                className="py-2.5 px-3 bg-white/10 hover:bg-white/20 disabled:opacity-60 border border-white/20 text-white text-xs font-bold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Test Owner</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Shared accounts for trying the app — anything saved in them is visible to everyone who uses them.
            </p>
          </div>

          <div className="mt-6 pt-6 border-t border-slate-700/80 space-y-3">
            <p className="text-xs font-semibold text-sky-200">Moderation team</p>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="w-full py-2.5 px-4 bg-emerald-700 text-white hover:bg-emerald-600 text-xs font-bold rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin / Verifier Console</span>
            </button>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="md:col-span-7 p-8">
          <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrors({});
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#0F1E36] shadow-sm' : 'text-slate-600'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrors({});
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#0F1E36] shadow-sm' : 'text-slate-600'
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <p className="block text-xs font-semibold text-slate-700 mb-1.5">
                I am registering / signing in as:
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    role === 'student'
                      ? 'bg-sky-50 border-sky-600 text-[#0F1E36]'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Student / Tenant
                </button>
                <button
                  type="button"
                  onClick={() => setRole('owner')}
                  className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    role === 'owner'
                      ? 'bg-sky-50 border-sky-600 text-[#0F1E36]'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Property Owner
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label htmlFor="auth-field-1" className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input id="auth-field-1"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
                {errors['name'] && <p className="mt-1 text-xs text-rose-600">{errors['name']}</p>}
              </div>
            )}

            <div>
              <label htmlFor="auth-field-2" className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input id="auth-field-2"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              {errors['email'] && <p className="mt-1 text-xs text-rose-600">{errors['email']}</p>}
            </div>

            <div>
              <label htmlFor="auth-field-3" className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <input id="auth-field-3"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              {errors['password'] && <p className="mt-1 text-xs text-rose-600">{errors['password']}</p>}
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="mt-1.5 text-xs font-semibold text-sky-700 hover:underline"
                >
                  Forgot password or first time signing in here?
                </button>
              )}
            </div>

            {mode === 'register' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="auth-field-4" className="block text-xs font-semibold text-slate-700 mb-1">
                    Preferred City
                  </label>
                  <select id="auth-field-4"
                    value={preferredCity}
                    onChange={(e) => setPreferredCity(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {SUPPORTED_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="auth-field-5" className="block text-xs font-semibold text-slate-700 mb-1">
                    {role === 'owner' ? 'Property Group Name' : 'College / Workplace'}
                  </label>
                  <input id="auth-field-5"
                    type="text"
                    value={collegeOrCompany}
                    onChange={(e) => setCollegeOrCompany(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="auth-field-6" className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone (Sample)
                  </label>
                  <input id="auth-field-6"
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                  {errors['phone'] && <p className="mt-1 text-xs text-rose-600">{errors['phone']}</p>}
                </div>
                <div>
                  <label htmlFor="auth-field-7" className="block text-xs font-semibold text-slate-700 mb-1">
                    Monthly Budget (₹)
                  </label>
                  <input id="auth-field-7"
                    type="number"
                    min={3000}
                    max={100000}
                    value={monthlyBudget}
                    onChange={(e) => setMonthlyBudget(Number(e.target.value) || 0)}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                  {errors['monthlyBudget'] && (
                    <p className="mt-1 text-xs text-rose-600">{errors['monthlyBudget']}</p>
                  )}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 bg-[#0F1E36] hover:bg-[#162b4d] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {mode === 'login' ? (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
                </>
              )}
            </button>

            <div className="relative my-2 flex items-center">
              <div className="flex-grow border-t border-slate-200" />
              <span className="px-3 text-[11px] font-medium text-slate-400">or</span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 px-3 bg-white hover:bg-slate-50 disabled:opacity-60 text-[#1F1F1F] border border-[#747775] text-sm font-medium rounded-xl transition-colors inline-flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <GoogleLogo />
              <span>Continue with Google</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export const Route = createFileRoute('/auth')({
  head: () => ({
    meta: [
      { title: 'Sign In or Create an Account — Smart Rental Finder' },
      { name: 'description', content: 'Sign in to save favourites, schedule visits, find roommates or list your property.' },
      { property: 'og:title', content: 'Sign In or Create an Account — Smart Rental Finder' },
      { property: 'og:description', content: 'Sign in to save favourites, schedule visits, find roommates or list your property.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: AuthPage,
});
