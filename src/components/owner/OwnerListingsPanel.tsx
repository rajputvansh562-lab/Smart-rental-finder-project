import { AlertTriangle, Calendar, Clock, Edit3, ShieldCheck, Trash2 } from 'lucide-react';
import { PropertyImage } from '@/components/rental/PropertyImage';
import { useApp } from '@/context/AppContext';
import type { Property, VisitRequest } from '@/types/rental';
import { AVAILABILITY_STATUSES, oneOf } from '@/types/rental-values';
import { formatINR } from '@/utils/distance';

interface OwnerListingsPanelProps {
  ownerListings: Property[];
  incomingVisits: VisitRequest[];
  onEdit: (property: Property) => void;
}

/** The owner's listings with quick actions, and visit requests for those listings. */
export function OwnerListingsPanel({
  ownerListings,
  incomingVisits,
  onEdit,
}: OwnerListingsPanelProps) {
  const { updateProperty, deleteProperty, updateVisitStatus } = useApp();

  return (
    <div className="lg:col-span-5 space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <h2 className="text-lg font-bold text-[#0F1E36]">
          Your Active Listings ({ownerListings.length})
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Update availability status, edit details, or remove listings anytime.
        </p>
      </div>

      {ownerListings.map((prop) => (
        <div
          key={prop.id}
          className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col gap-3"
        >
          <div className="flex gap-3.5">
            <div className="w-24 aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 shrink-0">
              <PropertyImage src={prop.images[0]} alt={prop.name} className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-bold text-[#0F1E36] truncate">{prop.name}</h3>
              <p className="text-xs text-slate-500 truncate">
                {prop.locality}, {prop.city}
              </p>
              <p className="mt-1 text-sm font-bold text-[#0F1E36] tabular-nums">
                {formatINR(prop.monthlyRent)}/mo
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                {prop.verificationStatus === 'verified' ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified
                  </span>
                ) : prop.verificationStatus === 'rejected' ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Unverified / Declined
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                    <Clock className="w-3.5 h-3.5" />
                    Pending Verification
                  </span>
                )}
                {prop.duplicateSuspected && (
                  <span className="font-semibold text-rose-600">· Duplicate Flagged</span>
                )}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <select
              value={prop.availability}
              onChange={(e) =>
                updateProperty(prop.id, {
                  availability: oneOf(AVAILABILITY_STATUSES, e.target.value, prop.availability),
                })
              }
              aria-label={`Availability for ${prop.name}`}
              className="h-8 px-2.5 text-xs font-medium border border-slate-300 rounded-lg bg-white"
            >
              <option value="Available">Available</option>
              <option value="Limited Rooms">Limited Rooms</option>
              <option value="Full">Full</option>
            </select>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onEdit(prop)}
                className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => deleteProperty(prop.id)}
                className="px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      ))}

      {/* Incoming Visit Requests Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <h2 className="text-base font-bold text-[#0F1E36] flex items-center gap-2">
          <Calendar className="w-4 h-4 text-sky-700" />
          <span>Property Visit Requests ({incomingVisits.length})</span>
        </h2>

        {incomingVisits.length === 0 ? (
          <p className="text-xs text-slate-500">
            No scheduled visits for your properties yet.
          </p>
        ) : (
          <div className="space-y-3">
            {incomingVisits.map((v) => (
              <div
                key={v.id}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#0F1E36]">{v.propertyName}</p>
                    <p className="text-[11px] text-slate-600">
                      {v.tenantName} · {v.visitDate} ({v.timeSlot})
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-bold capitalize ${
                      v.status === 'approved'
                        ? 'text-emerald-700'
                        : v.status === 'rejected'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                    }`}
                  >
                    {v.status}
                  </span>
                </div>
                {v.notes && <p className="text-[11px] text-slate-600">{v.notes}</p>}
                {v.status === 'pending' && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => updateVisitStatus(v.id, 'approved')}
                      className="px-3 py-1 text-[11px] font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-md cursor-pointer"
                    >
                      Approve Visit
                    </button>
                    <button
                      type="button"
                      onClick={() => updateVisitStatus(v.id, 'rejected')}
                      className="px-3 py-1 text-[11px] font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-md cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
