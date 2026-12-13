import { Check, UserCheck, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { RoommateConnectionRequest } from '@/types/rental';
import { formatINR } from '@/utils/distance';

interface RoommateRequestsTabProps {
  incomingRequests: RoommateConnectionRequest[];
  sentRequests: RoommateConnectionRequest[];
  onDiscover: () => void;
}

/** Connection requests the member received and sent. */
export function RoommateRequestsTab({
  incomingRequests,
  sentRequests,
  onDiscover,
}: RoommateRequestsTabProps) {
  const { respondRoommateRequest } = useApp();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Incoming Requests */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <h2 className="text-base font-bold text-[#0F1E36]">
          Incoming Connection Requests ({incomingRequests.length})
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Accept or reject requests from students looking for shared accommodation.
        </p>

        {incomingRequests.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">No incoming requests yet.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {incomingRequests.map((req) => (
              <div
                key={req.id}
                className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#0F1E36]">{req.senderName}</p>
                    <p className="text-xs text-slate-600">
                      {req.senderCollege || 'Campus Student'} ·{' '}
                      {req.senderLocality || 'Preferred Area'}
                      {req.senderBudget ? ` · Budget ${formatINR(req.senderBudget)}/mo` : ''}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wide ${
                      req.status === 'accepted'
                        ? 'text-emerald-700'
                        : req.status === 'rejected'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed bg-white border border-slate-200 rounded-lg p-2.5">
                  “{req.message}”
                </p>

                {req.status === 'pending' ? (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => respondRoommateRequest(req.id, 'accepted')}
                      className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept Request</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => respondRoommateRequest(req.id, 'rejected')}
                      className="flex-1 py-2 px-3 bg-white border border-slate-300 hover:bg-rose-50 hover:border-rose-300 text-slate-700 hover:text-rose-700 text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject Request</span>
                    </button>
                  </div>
                ) : req.status === 'accepted' ? (
                  <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4" />
                    <span>Connected via moderated in-app intro (phone & address stay private).</span>
                  </p>
                ) : (
                  <p className="text-xs text-slate-500">Request declined.</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sent Requests */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <h2 className="text-base font-bold text-[#0F1E36]">
          Sent Requests ({sentRequests.length})
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Track your safe intro messages without sharing personal contact details prematurely.
        </p>

        {sentRequests.length === 0 ? (
          <div className="mt-6 border border-dashed border-slate-300 rounded-xl p-6 text-center">
            <p className="text-sm text-slate-600">You haven&apos;t sent any roommate requests yet.</p>
            <button
              type="button"
              onClick={() => onDiscover()}
              className="mt-3 px-4 py-2 text-xs font-semibold bg-[#0F1E36] text-white rounded-lg cursor-pointer"
            >
              Browse Compatible Roommates
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {sentRequests.map((req) => (
              <div
                key={req.id}
                className="border border-slate-200 rounded-xl p-4 space-y-2 bg-slate-50/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[#0F1E36]">To: {req.targetName}</p>
                  <span className="text-[11px] font-semibold text-sky-700 uppercase">
                    {req.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600">“{req.message}”</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
