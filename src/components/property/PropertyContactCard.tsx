import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, Clock, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { Property } from '@/types/rental';
import { formatINR } from '@/utils/distance';

const TIME_SLOTS = [
  '10:00 AM - 12:00 PM',
  '12:30 PM - 02:30 PM',
  '03:00 PM - 05:00 PM',
  '05:30 PM - 07:00 PM',
];
const DEFAULT_SLOT = '10:00 AM - 12:00 PM';

/** Rent, owner contact and the visit request form shown beside a listing. */
export function PropertyContactCard({ property }: { property: Property }) {
  const { user, scheduleVisit, showToast } = useApp();

  const [visitOpen, setVisitOpen] = useState(false);
  const [visitName, setVisitName] = useState(user?.name || '');
  const [visitEmail, setVisitEmail] = useState(user?.email || '');
  // Dates are read after load so server and browser markup match.
  const [todayIso, setTodayIso] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [visitSlot, setVisitSlot] = useState(DEFAULT_SLOT);
  const [visitNotes, setVisitNotes] = useState(
    'Interested in viewing rooms and checking food/Wi-Fi availability.'
  );

  useEffect(() => {
    setTodayIso(new Date().toISOString().slice(0, 10));
    setVisitDate(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  }, []);

  useEffect(() => {
    if (user) {
      setVisitName(user.name);
      setVisitEmail(user.email);
    }
  }, [user]);

  const handleScheduleVisit = (e: FormEvent) => {
    e.preventDefault();
    const finalName = (user?.name || visitName).trim();
    const finalEmail = (user?.email || visitEmail).trim();
    const todayIso = new Date().toISOString().slice(0, 10);

    if (finalName.length < 2 || !visitDate) {
      showToast('Please enter your full name and choose a visit date.', 'error');
      return;
    }
    if (visitDate < todayIso) {
      showToast('Please choose today or an upcoming date for your visit.', 'error');
      return;
    }
    if (finalEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(finalEmail)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    void scheduleVisit({
      propertyId: property.id,
      propertyName: property.name,
      ownerId: property.ownerId,
      tenantId: user?.id || 'guest-tenant',
      tenantName: finalName,
      tenantEmail: finalEmail || 'guest.visitor@example.com',
      visitDate,
      timeSlot: visitSlot,
      notes: visitNotes.trim(),
    });
    setVisitOpen(false);
  };

  return (
    <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <p className="text-xs text-slate-500">Monthly Rent</p>
        <p className="mt-1 text-3xl font-extrabold text-[#0F1E36] tabular-nums">
          {formatINR(property.monthlyRent)}
          <span className="text-sm font-normal text-slate-500">/month</span>
        </p>
        <p className="mt-1 text-xs text-slate-500 tabular-nums">
          Deposit: {formatINR(property.securityDeposit)} · Zero Brokerage
        </p>

        <div className="mt-5 pt-5 border-t border-slate-100">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-500">Owner Details (Sample Data)</p>
            {property.ownerVerified ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified Owner
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                <Clock className="w-3.5 h-3.5" />
                Unverified
              </span>
            )}
          </div>
          <p className="mt-1 text-base font-bold text-[#0F1E36]">{property.ownerName}</p>
          <p className="mt-0.5 text-xs text-slate-600 tabular-nums">{property.ownerPhone}</p>
          <p className="text-xs text-slate-500">{property.ownerEmail}</p>
        </div>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={() => setVisitOpen((prev) => !prev)}
            className="w-full py-3 px-4 bg-[#0F1E36] hover:bg-[#162b4d] text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-sky-300" />
            <span>Schedule Property Visit</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={`tel:${property.ownerWhatsapp}`}
              onClick={(e) => {
                e.preventDefault();
                showToast(`Sample call dialer: ${property.ownerPhone}`, 'info');
              }}
              className="py-2.5 px-3 bg-sky-50 hover:bg-sky-100 text-[#0F1E36] border border-sky-200 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call Owner</span>
            </a>
            <a
              href={`https://wa.me/${property.ownerWhatsapp}?text=${encodeURIComponent(
                `Hi, I am interested in ${property.name} listed on Smart Rental Finder.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>

        {visitOpen && (
          <form
            onSubmit={handleScheduleVisit}
            className="mt-5 pt-5 border-t border-slate-200 space-y-3"
          >
            <p className="text-xs font-bold text-[#0F1E36]">Request Date & Time Slot</p>
            {!user && (
              <>
                <input
                  type="text"
                  value={visitName}
                  onChange={(e) => setVisitName(e.target.value)}
                  placeholder="Your Full Name"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <input
                  type="email"
                  value={visitEmail}
                  onChange={(e) => setVisitEmail(e.target.value)}
                  placeholder="Your Email (optional)"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label htmlFor="property-field-2" className="block text-[11px] text-slate-500 mb-1">Visit Date</label>
                <input id="property-field-2"
                  type="date"
                  min={todayIso}
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="property-field-3" className="block text-[11px] text-slate-500 mb-1">Time Slot</label>
                <select id="property-field-3"
                  value={visitSlot}
                  onChange={(e) => setVisitSlot(e.target.value)}
                  className="w-full px-2 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <textarea
              rows={2}
              value={visitNotes}
              onChange={(e) => setVisitNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2 bg-[#0F1E36] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Confirm Visit Request
              </button>
              <button
                type="button"
                onClick={() => setVisitOpen(false)}
                className="px-3 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </aside>
  );
}
