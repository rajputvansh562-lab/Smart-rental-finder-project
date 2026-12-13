import { Calendar, Lock, ShieldCheck, X } from 'lucide-react';
import {
  computeRoommateCompatibility,
  getInitials,
  type CompatibilityPrefs,
} from '@/components/roommates/compatibility';
import { useApp } from '@/context/AppContext';
import type { RoommateProfile } from '@/types/rental';
import { formatINR } from '@/utils/distance';

interface RoommateProfileModalProps {
  selectedProfile: RoommateProfile;
  prefs: CompatibilityPrefs;
  connectMsg: string;
  onClose: () => void;
}

/** Full roommate profile with compatibility reasons and connect actions. */
export function RoommateProfileModal({
  selectedProfile,
  prefs,
  connectMsg,
  onClose,
}: RoommateProfileModalProps) {
  const { shortlistedRoommates, roommateConnections, toggleShortlistRoommate, sendRoommateRequest } =
    useApp();

  return (
    <div className="fixed inset-0 z-50 bg-[#0F1E36]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        {(() => {
          const comp = computeRoommateCompatibility(selectedProfile, prefs);
          const isShortlisted = shortlistedRoommates.includes(selectedProfile.id);
          const alreadySent = roommateConnections.some(
            (c) => c.targetProfileId === selectedProfile.id && c.direction !== 'incoming'
          );
          return (
            <>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${
                      selectedProfile.avatarBg || 'from-[#0F1E36] to-sky-700'
                    } text-white font-bold text-lg flex items-center justify-center shrink-0`}
                  >
                    {getInitials(selectedProfile.displayName)}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#0F1E36] flex items-center gap-1.5">
                      <span>{selectedProfile.displayName}</span>
                      <ShieldCheck className="w-4 h-4 text-sky-600" />
                    </h3>
                    <p className="text-xs text-slate-600">
                      {selectedProfile.occupation} · {selectedProfile.institutionOrCompany}
                    </p>
                    <p className="text-xs font-semibold text-emerald-700 mt-0.5 tabular-nums">
                      {comp.percentage}% Lifestyle & Budget Compatibility
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onClose()}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div>
                  <p className="text-slate-500">Monthly Budget</p>
                  <p className="font-mono font-bold text-[#0F1E36] text-sm tabular-nums">
                    {formatINR(selectedProfile.maxBudget)}/month
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Preferred Location</p>
                  <p className="font-semibold text-[#0F1E36]">
                    {selectedProfile.preferredLocality}, {selectedProfile.city}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Room Sharing</p>
                  <p className="font-semibold text-slate-800">
                    {selectedProfile.roomSharingPreference}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Preferred Move-In</p>
                  <p className="font-semibold text-slate-800 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-sky-700" />
                    <span>{selectedProfile.moveInMonth}</span>
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Food & Sleep Schedule</p>
                  <p className="font-semibold text-slate-800">
                    {selectedProfile.dietPreference} · {selectedProfile.sleepSchedule}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Cleanliness</p>
                  <p className="font-semibold text-slate-800">
                    {selectedProfile.cleanliness || 'Organized'}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 mb-1">About</p>
                <p className="text-sm text-slate-700 leading-relaxed">{selectedProfile.bio}</p>
              </div>

              {selectedProfile.hobbies && selectedProfile.hobbies.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-1.5">
                    Hobbies & Interests
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedProfile.hobbies.map((hobby) => (
                      <span
                        key={hobby}
                        className="px-2.5 py-1 text-xs bg-sky-50 text-[#0F1E36] border border-sky-200 rounded-lg"
                      >
                        {hobby}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {comp.reasons.length > 0 && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900">
                  <p className="font-semibold mb-1">Why you match:</p>
                  <p>{comp.reasons.join(' · ')}</p>
                </div>
              )}

              <div className="bg-slate-100 rounded-xl px-3 py-2 text-[11px] text-slate-600 flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>
                  Phone number and exact street address remain hidden until both parties accept
                  an in-app connection request.
                </span>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => toggleShortlistRoommate(selectedProfile.id)}
                  className="px-4 py-2.5 text-xs font-semibold border border-slate-300 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  {isShortlisted ? 'Remove Shortlist' : 'Shortlist Roommate'}
                </button>
                {!alreadySent ? (
                  <button
                    type="button"
                    onClick={() => {
                      const msg =
                        connectMsg.trim() ||
                        'Hi! Our budget and study schedule look compatible. Would you like to connect?';
                      void sendRoommateRequest(
                        selectedProfile.id,
                        selectedProfile.displayName,
                        msg
                      );
                      onClose();
                    }}
                    className="flex-1 py-2.5 px-4 bg-[#0F1E36] hover:bg-[#162b4d] text-white text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Send Connection Request
                  </button>
                ) : (
                  <span className="flex-1 py-2.5 px-4 bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold rounded-xl text-center">
                    Request Already Sent
                  </span>
                )}
              </div>
            </>
          );
        })()}
      </div>
    </div>
  );
}
