import { createFileRoute } from '@tanstack/react-router';
import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Eye,
  Heart,
  Inbox,
  Lock,
  MapPin,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SUPPORTED_CITIES } from '@/data/rentalData';
import {
  computeRoommateCompatibility,
  getInitials,
  type CompatibilityPrefs,
} from '@/components/roommates/compatibility';
import { RoommateProfileForm } from '@/components/roommates/RoommateProfileForm';
import { RoommateProfileModal } from '@/components/roommates/RoommateProfileModal';
import { RoommateRequestsTab } from '@/components/roommates/RoommateRequestsTab';
import { useRoommateForm } from '@/components/roommates/use-roommate-form';
import type { RoomType, RoommateProfile } from '@/types/rental';
import { ROOM_TYPES, oneOf } from '@/types/rental-values';
import { formatINR } from '@/utils/distance';

function RoommateFinderPage() {
  const {
    roommateProfiles,
    myRoommateProfile,
    saveMyRoommateProfile,
    shortlistedRoommates,
    toggleShortlistRoommate,
    roommateConnections,
    sendRoommateRequest,
    language,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'discover' | 'shortlisted' | 'requests'>('discover');
  const [cityFilter, setCityFilter] = useState('All');
  const [maxBudgetFilter, setMaxBudgetFilter] = useState(15000);
  const [genderFilter, setGenderFilter] = useState<'All' | 'Male' | 'Female'>('All');
  const [sharingFilter, setSharingFilter] = useState<'All' | RoomType>('All');
  const [lifestyleQuery, setLifestyleQuery] = useState('');
  const [sortByCompatibility, setSortByCompatibility] = useState(true);

  const [connectTargetId, setConnectTargetId] = useState<string | null>(null);
  const [connectMsg, setConnectMsg] = useState(
    'Hi! Our budget, locality, and study routines look very compatible. Would you like to connect safely here?'
  );
  const [selectedProfile, setSelectedProfile] = useState<RoommateProfile | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const form = useRoommateForm();
  const {
    displayName,
    collegeOrWorkplace,
    preferredCity,
    preferredLocality,
    monthlyBudget,
    sharingType,
    moveInDate,
    foodPreference,
    studySleepPref,
    cleanlinessPref,
    hobbiesInput,
    genderPref,
    bioInput,
  } = form;

  const activeMatchingPrefs: CompatibilityPrefs = useMemo(
    () => ({
      city: myRoommateProfile?.city || preferredCity,
      preferredLocality: myRoommateProfile?.preferredLocality || preferredLocality,
      maxBudget: myRoommateProfile?.maxBudget || monthlyBudget,
      roomSharingPreference: myRoommateProfile?.roomSharingPreference || sharingType,
      dietPreference: myRoommateProfile?.dietPreference || foodPreference,
      sleepSchedule: myRoommateProfile?.sleepSchedule || studySleepPref,
      cleanliness: myRoommateProfile?.cleanliness || cleanlinessPref,
      hobbies:
        myRoommateProfile?.hobbies ||
        hobbiesInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
    }),
    [
      myRoommateProfile,
      preferredCity,
      preferredLocality,
      monthlyBudget,
      sharingType,
      foodPreference,
      studySleepPref,
      cleanlinessPref,
      hobbiesInput,
    ]
  );

  const scoredProfiles = useMemo(() => {
    return roommateProfiles
      .filter((rm) => rm.id !== myRoommateProfile?.id)
      .map((rm) => ({
        profile: rm,
        compatibility: computeRoommateCompatibility(rm, activeMatchingPrefs),
      }));
  }, [roommateProfiles, myRoommateProfile, activeMatchingPrefs]);

  const displayedProfiles = useMemo(() => {
    const base = scoredProfiles.filter(({ profile: rm }) => {
      if (activeTab === 'shortlisted' && !shortlistedRoommates.includes(rm.id)) return false;
      if (activeTab === 'discover') {
        if (cityFilter !== 'All' && rm.city !== cityFilter) return false;
        if (rm.maxBudget > maxBudgetFilter) return false;
        if (genderFilter !== 'All' && rm.gender !== genderFilter && rm.gender !== 'Any') return false;
        if (sharingFilter !== 'All' && rm.roomSharingPreference !== sharingFilter) return false;
        if (lifestyleQuery.trim()) {
          const q = lifestyleQuery.trim().toLowerCase();
          const hay = `${rm.displayName} ${rm.preferredLocality} ${rm.institutionOrCompany} ${rm.lifestyleTags.join(' ')} ${(rm.hobbies || []).join(' ')} ${rm.dietPreference} ${rm.sleepSchedule} ${rm.cleanliness}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
      }
      return true;
    });

    return sortByCompatibility
      ? base.toSorted((a, b) => b.compatibility.percentage - a.compatibility.percentage)
      : base;
  }, [
    scoredProfiles,
    activeTab,
    shortlistedRoommates,
    cityFilter,
    maxBudgetFilter,
    genderFilter,
    sharingFilter,
    lifestyleQuery,
    sortByCompatibility,
  ]);

  const incomingRequests = roommateConnections.filter((c) => c.direction === 'incoming');
  const sentRequests = roommateConnections.filter((c) => c.direction !== 'incoming');
  const pendingIncomingCount = incomingRequests.filter((c) => c.status === 'pending').length;

  const handleFindCompatibleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !collegeOrWorkplace.trim() || !preferredLocality.trim()) {
      showToast('Please enter your display name, college/workplace, and preferred location.', 'error');
      return;
    }
    if (!monthlyBudget || monthlyBudget < 2000 || monthlyBudget > 100000) {
      showToast('Please enter a valid monthly budget between ₹2,000 and ₹1,00,000.', 'error');
      return;
    }

    const parsedHobbies = hobbiesInput
      .split(',')
      .map((h) => h.trim())
      .filter(Boolean)
      .slice(0, 6);

    const maskedDisplay = displayName.trim().includes(' ')
      ? `${displayName.trim().split(' ')[0] ?? ''} ${displayName.trim().split(' ')[1]?.[0] ?? ''}.`
      : displayName.trim();

    void saveMyRoommateProfile({
      displayName: maskedDisplay,
      age: 21,
      gender: genderPref,
      occupation: 'Student / Young Professional',
      institutionOrCompany: collegeOrWorkplace.trim(),
      city: preferredCity,
      preferredLocality: preferredLocality.trim(),
      maxBudget: monthlyBudget,
      roomSharingPreference: sharingType,
      lifestyleTags: [foodPreference, studySleepPref, cleanlinessPref],
      dietPreference: foodPreference,
      sleepSchedule: studySleepPref,
      cleanliness: cleanlinessPref,
      hobbies: parsedHobbies.length > 0 ? parsedHobbies : ['Reading', 'Music'],
      bio: bioInput.trim() || 'Looking for a compatible roommate.',
      moveInMonth: moveInDate || 'Flexible',
      avatarBg: 'from-[#0F1E36] to-sky-700',
    });

    setCityFilter(preferredCity);
    setMaxBudgetFilter(Math.max(monthlyBudget + 2500, 10000));
    setSortByCompatibility(true);
    setActiveTab('discover');
    setFormOpen(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold text-sky-700">
            {language === 'hi'
              ? 'गोपनीयता-सुरक्षित रूममेट मैचिंग'
              : 'Smart Lifestyle Compatibility · Privacy Protected'}
          </p>
          <h1 className="mt-1 text-3xl font-bold text-[#0F1E36] tracking-tight">
            {language === 'hi' ? 'अपना रूममेट खोजें (Find Your Roommate)' : 'Find Your Roommate'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Discover compatible roommates matched by college or workplace, monthly budget,
            room-sharing preference, diet, study schedule, cleanliness, and hobbies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setFormOpen((prev) => !prev)}
            className="px-4 py-2.5 bg-[#0F1E36] hover:bg-[#162b4d] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {formOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{myRoommateProfile ? 'Update My Roommate Profile' : 'Create Roommate Profile'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSortByCompatibility(true);
              setActiveTab('discover');
              showToast('Sorted roommates by highest compatibility percentage.', 'info');
            }}
            className="px-4 py-2.5 bg-sky-50 hover:bg-sky-100 text-[#0F1E36] border border-sky-200 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-sky-700" />
            <span>Find Compatible Roommates</span>
          </button>
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="mb-6 bg-sky-50 border border-sky-200 rounded-xl px-4 py-3 flex items-center gap-3 text-xs text-slate-700">
        <Lock className="w-4 h-4 text-sky-700 shrink-0" />
        <span>
          <strong>Privacy First:</strong> Personal phone numbers, emails, and exact street addresses
          are never exposed. Use the in-app connection request workflow to introduce yourself safely.
        </span>
      </div>

      {formOpen && (
        <RoommateProfileForm
          form={form}
          onSubmit={handleFindCompatibleSubmit}
          onCancel={() => setFormOpen(false)}
        />
      )}

      {/* Navigation Tabs: Discover / Shortlisted / Connection Requests */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('discover')}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'discover'
                ? 'bg-[#0F1E36] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Discover Matches ({scoredProfiles.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('shortlisted')}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'shortlisted'
                ? 'bg-[#0F1E36] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Shortlisted ({shortlistedRoommates.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'requests'
                ? 'bg-[#0F1E36] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>
              Connection Requests
              {pendingIncomingCount > 0 ? ` (${pendingIncomingCount} pending)` : ''}
            </span>
          </button>
        </div>

        {activeTab === 'discover' && (
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={sortByCompatibility}
              onChange={(e) => setSortByCompatibility(e.target.checked)}
              className="accent-[#0F1E36]"
            />
            <span>Sort by highest compatibility %</span>
          </label>
        )}
      </div>

      {activeTab === 'requests' && (
        <RoommateRequestsTab
          incomingRequests={incomingRequests}
          sentRequests={sentRequests}
          onDiscover={() => setActiveTab('discover')}
        />
      )}

      {/* Discover & Shortlisted Views */}
      {activeTab !== 'requests' && (
        <>
          {activeTab === 'discover' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="h-10 px-3 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="All">All Cities</option>
                {SUPPORTED_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={genderFilter}
                onChange={(e) => setGenderFilter(oneOf(['All', 'Male', 'Female'], e.target.value, 'All'))}
                className="h-10 px-3 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="All">Any Gender</option>
                <option value="Female">Female Roommates</option>
                <option value="Male">Male Roommates</option>
              </select>

              <select
                value={sharingFilter}
                onChange={(e) => setSharingFilter(oneOf<'All' | RoomType>(['All', ...ROOM_TYPES], e.target.value, 'All'))}
                className="h-10 px-3 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="All">Any Sharing Preference</option>
                <option value="Double Sharing">Double Sharing</option>
                <option value="Single Sharing">Single Sharing (Shared Flat)</option>
                <option value="Triple Sharing">Triple Sharing</option>
              </select>

              <div>
                <div className="flex justify-between text-[11px] text-slate-600 mb-0.5">
                  <span>Max Budget</span>
                  <span className="font-mono font-bold tabular-nums">
                    {formatINR(maxBudgetFilter)}
                  </span>
                </div>
                <input
                  type="range"
                  min={5000}
                  max={16000}
                  step={500}
                  value={maxBudgetFilter}
                  onChange={(e) => setMaxBudgetFilter(Number(e.target.value))}
                  className="w-full accent-[#0F1E36] cursor-pointer"
                />
              </div>

              <input
                type="text"
                value={lifestyleQuery}
                onChange={(e) => setLifestyleQuery(e.target.value)}
                placeholder="Search college, hobby, veg..."
                className="h-10 px-3 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          )}

          {displayedProfiles.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
              <Users className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="mt-3 text-lg font-bold text-[#0F1E36]">
                {activeTab === 'shortlisted'
                  ? 'No shortlisted roommates yet'
                  : 'No matching roommate profiles'}
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                {activeTab === 'shortlisted'
                  ? 'Click the Shortlist button on any roommate profile card to save finalists here.'
                  : 'Try increasing your budget ceiling or clearing city/lifestyle filters.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedProfiles.map(({ profile: rm, compatibility }) => {
                const existingSent = roommateConnections.find(
                  (c) => c.targetProfileId === rm.id && c.direction !== 'incoming'
                );
                const isConnecting = connectTargetId === rm.id;
                const isShortlisted = shortlistedRoommates.includes(rm.id);
                const scoreColor =
                  compatibility.percentage >= 80
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    : compatibility.percentage >= 65
                      ? 'text-sky-700 bg-sky-50 border-sky-200'
                      : 'text-slate-700 bg-slate-50 border-slate-200';

                return (
                  <article
                    key={rm.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between hover:border-sky-300 transition-colors"
                  >
                    <div>
                      {/* Card Top: Avatar + Name + Compatibility % */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${
                              rm.avatarBg || 'from-[#0F1E36] to-sky-700'
                            } text-white font-bold text-sm flex items-center justify-center shrink-0`}
                          >
                            {getInitials(rm.displayName)}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-[#0F1E36] flex items-center gap-1 truncate">
                              <span className="truncate">{rm.displayName}</span>
                              <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" />
                            </h3>
                            <p className="text-xs text-slate-600 truncate">
                              {rm.institutionOrCompany}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {rm.occupation} · {rm.gender}
                            </p>
                          </div>
                        </div>

                        <div
                          className={`px-2.5 py-1 rounded-lg border text-right shrink-0 ${scoreColor}`}
                        >
                          <p className="text-xs font-extrabold tabular-nums">
                            {compatibility.percentage}%
                          </p>
                          <p className="text-[10px] font-medium">Match</p>
                        </div>
                      </div>

                      {/* Budget + Location */}
                      <div className="mt-4 flex items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2">
                        <span className="text-slate-700 flex items-center gap-1.5 min-w-0 truncate">
                          <MapPin className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                          <span className="truncate">
                            {rm.preferredLocality}, {rm.city}
                          </span>
                        </span>
                        <span className="font-mono font-extrabold text-[#0F1E36] tabular-nums shrink-0">
                          {formatINR(rm.maxBudget)}/mo
                        </span>
                      </div>

                      <p className="mt-3 text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {rm.bio}
                      </p>

                      {/* Lifestyle Details */}
                      <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1.5">
                        <p>
                          <strong className="text-slate-800">Sharing:</strong>{' '}
                          {rm.roomSharingPreference} · Move-in: {rm.moveInMonth}
                        </p>
                        <p>
                          <strong className="text-slate-800">Lifestyle:</strong>{' '}
                          {rm.dietPreference} · {rm.sleepSchedule} · {rm.cleanliness || 'Organized'}
                        </p>
                        {rm.hobbies && rm.hobbies.length > 0 && (
                          <p className="text-[11px] text-slate-500 truncate">
                            <strong className="text-slate-700">Hobbies:</strong>{' '}
                            {rm.hobbies.join(', ')}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions: Shortlist, View Profile, Send Connection Request */}
                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedProfile(rm)}
                          className="flex-1 py-2 px-3 bg-slate-100 hover:bg-slate-200 text-[#0F1E36] text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Profile</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleShortlistRoommate(rm.id)}
                          className={`py-2 px-3 text-xs font-semibold rounded-xl border inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            isShortlisted
                              ? 'bg-rose-50 border-rose-200 text-rose-700'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${isShortlisted ? 'fill-rose-600 text-rose-600' : ''}`}
                          />
                          <span>{isShortlisted ? 'Shortlisted' : 'Shortlist'}</span>
                        </button>
                      </div>

                      {existingSent ? (
                        <div className="py-2 px-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center justify-center gap-1.5">
                          <UserCheck className="w-4 h-4" />
                          <span>Connection Request Sent (Contact Protected)</span>
                        </div>
                      ) : isConnecting ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!connectMsg.trim()) {
                              showToast('Please include a short intro message before sending.', 'error');
                              return;
                            }
                            void sendRoommateRequest(rm.id, rm.displayName, connectMsg.trim());
                            setConnectTargetId(null);
                          }}
                          className="space-y-2 pt-1"
                        >
                          <textarea
                            rows={2}
                            value={connectMsg}
                            onChange={(e) => setConnectMsg(e.target.value)}
                            className="w-full p-2 text-xs border border-slate-300 rounded-lg"
                          />
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              className="flex-1 py-2 text-xs font-semibold bg-[#0F1E36] text-white rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
                              <span>Send Request</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConnectTargetId(null)}
                              className="px-3 py-2 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConnectTargetId(rm.id)}
                          className="w-full py-2.5 px-4 bg-[#0F1E36] hover:bg-[#162b4d] text-white text-xs font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Send Connection Request</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {selectedProfile && (
        <RoommateProfileModal
          selectedProfile={selectedProfile}
          prefs={activeMatchingPrefs}
          connectMsg={connectMsg}
          onClose={() => setSelectedProfile(null)}
        />
      )}
    </div>
  );
}

export const Route = createFileRoute('/roommates')({
  head: () => ({
    meta: [
      { title: 'Roommate Finder — Smart Rental Finder' },
      { name: 'description', content: 'Find compatible roommates by budget, locality, lifestyle and habits, and connect safely.' },
      { property: 'og:title', content: 'Roommate Finder — Smart Rental Finder' },
      { property: 'og:description', content: 'Find compatible roommates by budget, locality, lifestyle and habits, and connect safely.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: RoommateFinderPage,
});
