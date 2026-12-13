import { Building2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';

/** Shown on the owner dashboard to visitors and tenant accounts. */
export function OwnerSignInPrompt() {
  const { user, becomeOwner, navigate } = useApp();

  return (
    <div className="max-w-3xl mx-auto px-4 py-14">
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
        <Building2 className="w-10 h-10 text-sky-700 mx-auto" />
        <h1 className="mt-4 text-2xl font-bold text-[#0F1E36]">
          Property Owner Dashboard
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-lg mx-auto">
          Sign in or register as a Property Owner to publish new PG, hostel, or rental room
          listings, upload photos, and manage room availability.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {user?.role === 'student' ? (
            <button
              type="button"
              onClick={() => void becomeOwner()}
              className="px-5 py-2.5 bg-[#0F1E36] hover:bg-[#162b4d] text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
            >
              Use My Account as a Property Owner
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="px-5 py-2.5 bg-[#0F1E36] hover:bg-[#162b4d] text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
            >
              Sign In or Register as Owner
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
