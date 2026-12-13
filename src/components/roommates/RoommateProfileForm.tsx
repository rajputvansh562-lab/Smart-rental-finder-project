import type { FormEvent } from 'react';
import { Sparkles } from 'lucide-react';
import type { RoommateForm } from '@/components/roommates/use-roommate-form';
import { SUPPORTED_CITIES } from '@/data/rentalData';
import { ROOM_TYPES, oneOf } from '@/types/rental-values';

interface RoommateProfileFormProps {
  form: RoommateForm;
  onSubmit: (event: FormEvent) => void;
  onCancel: () => void;
}

/** The roommate profile and matching preferences form. */
export function RoommateProfileForm({ form, onSubmit, onCancel }: RoommateProfileFormProps) {
  const {
    displayName,
    setDisplayName,
    collegeOrWorkplace,
    setCollegeOrWorkplace,
    preferredCity,
    setPreferredCity,
    preferredLocality,
    setPreferredLocality,
    monthlyBudget,
    setMonthlyBudget,
    sharingType,
    setSharingType,
    moveInDate,
    setMoveInDate,
    foodPreference,
    setFoodPreference,
    studySleepPref,
    setStudySleepPref,
    cleanlinessPref,
    setCleanlinessPref,
    hobbiesInput,
    setHobbiesInput,
    genderPref,
    setGenderPref,
    bioInput,
    setBioInput,
  } = form;

  return (
    <form
      onSubmit={onSubmit}
      className="mb-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-lg font-bold text-[#0F1E36]">
            Your Roommate Profile & Matching Preferences
          </h2>
          <p className="text-xs text-slate-500">
            Used to calculate real compatibility % across all demo and student profiles.
          </p>
        </div>
        <span className="text-xs font-medium text-sky-700">Contact Protected</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label htmlFor="roommates-field-1" className="block text-xs font-semibold text-slate-700 mb-1">
            First Name or Display Name *
          </label>
          <input id="roommates-field-1"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g. Ananya K."
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
          />
        </div>

        <div>
          <label htmlFor="roommates-field-2" className="block text-xs font-semibold text-slate-700 mb-1">
            College or Workplace *
          </label>
          <input id="roommates-field-2"
            type="text"
            value={collegeOrWorkplace}
            onChange={(e) => setCollegeOrWorkplace(e.target.value)}
            placeholder="e.g. TIT College Bhopal, MANIT, Infosys"
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
          />
        </div>

        <div>
          <label htmlFor="roommates-field-3" className="block text-xs font-semibold text-slate-700 mb-1">
            Preferred City
          </label>
          <select id="roommates-field-3"
            value={preferredCity}
            onChange={(e) => setPreferredCity(e.target.value)}
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
          >
            {SUPPORTED_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="roommates-field-4" className="block text-xs font-semibold text-slate-700 mb-1">
            Preferred Location / Locality *
          </label>
          <input id="roommates-field-4"
            type="text"
            value={preferredLocality}
            onChange={(e) => setPreferredLocality(e.target.value)}
            placeholder="e.g. Anand Nagar, MP Nagar, Kothrud"
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
          />
        </div>

        <div>
          <label htmlFor="roommates-field-5" className="block text-xs font-semibold text-slate-700 mb-1">
            Monthly Budget (₹)
          </label>
          <input id="roommates-field-5"
            type="number"
            min={3000}
            max={30000}
            step={500}
            value={monthlyBudget}
            onChange={(e) => setMonthlyBudget(Number(e.target.value) || 6000)}
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-sky-600"
          />
        </div>

        <div>
          <label htmlFor="roommates-field-6" className="block text-xs font-semibold text-slate-700 mb-1">
            Preferred Room-Sharing Type
          </label>
          <select id="roommates-field-6"
            value={sharingType}
            onChange={(e) => setSharingType(oneOf(ROOM_TYPES, e.target.value, 'Double Sharing'))}
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
          >
            <option value="Double Sharing">Double Sharing</option>
            <option value="Triple Sharing">Triple Sharing</option>
            <option value="Single Sharing">Single Sharing (Shared Flat)</option>
            <option value="Private Room">Private Room</option>
          </select>
        </div>

        <div>
          <label htmlFor="roommates-field-7" className="block text-xs font-semibold text-slate-700 mb-1">
            Preferred Move-In Date
          </label>
          <input id="roommates-field-7"
            type="date"
            value={moveInDate.match(/^\d{4}-\d{2}-\d{2}$/) ? moveInDate : '2027-01-15'}
            onChange={(e) => setMoveInDate(e.target.value)}
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-sky-600"
          />
        </div>

        <div>
          <label htmlFor="roommates-field-8" className="block text-xs font-semibold text-slate-700 mb-1">
            Food Preferences
          </label>
          <select id="roommates-field-8"
            value={foodPreference}
            onChange={(e) =>
              setFoodPreference(
                oneOf(['Vegetarian', 'Non-Vegetarian', 'Flexible'], e.target.value, 'Flexible'),
              )
            }
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
          >
            <option value="Vegetarian">Vegetarian</option>
            <option value="Non-Vegetarian">Non-Vegetarian</option>
            <option value="Flexible">Flexible (Both OK)</option>
          </select>
        </div>

        <div>
          <label htmlFor="roommates-field-9" className="block text-xs font-semibold text-slate-700 mb-1">
            Study & Sleep Schedule
          </label>
          <select id="roommates-field-9"
            value={studySleepPref}
            onChange={(e) =>
              setStudySleepPref(oneOf(['Early Bird', 'Night Owl', 'Flexible'], e.target.value, 'Flexible'))
            }
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
          >
            <option value="Early Bird">Early Bird (Morning Study)</option>
            <option value="Night Owl">Night Owl (Late Night Study)</option>
            <option value="Flexible">Flexible Schedule</option>
          </select>
        </div>

        <div>
          <label htmlFor="roommates-field-10" className="block text-xs font-semibold text-slate-700 mb-1">
            Cleanliness Preferences
          </label>
          <select id="roommates-field-10"
            value={cleanlinessPref}
            onChange={(e) =>
              setCleanlinessPref(oneOf(['Very Neat', 'Organized', 'Relaxed'], e.target.value, 'Organized'))
            }
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
          >
            <option value="Very Neat">Very Neat & Tidy</option>
            <option value="Organized">Organized Common Areas</option>
            <option value="Relaxed">Relaxed / Casual</option>
          </select>
        </div>

        <div>
          <label htmlFor="roommates-field-11" className="block text-xs font-semibold text-slate-700 mb-1">
            Gender Preference
          </label>
          <select id="roommates-field-11"
            value={genderPref}
            onChange={(e) => setGenderPref(oneOf(['Male', 'Female', 'Any'], e.target.value, 'Any'))}
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
          >
            <option value="Any">Any / Open</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
          </select>
        </div>

        <div>
          <label htmlFor="roommates-field-12" className="block text-xs font-semibold text-slate-700 mb-1">
            Hobbies & Interests (comma-separated)
          </label>
          <input id="roommates-field-12"
            type="text"
            value={hobbiesInput}
            onChange={(e) => setHobbiesInput(e.target.value)}
            placeholder="Coding, Badminton, Music, Reading"
            className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
          />
        </div>
      </div>

      <div>
        <label htmlFor="roommates-field-13" className="block text-xs font-semibold text-slate-700 mb-1">
          Short Roommate Intro Bio
        </label>
        <textarea id="roommates-field-13"
          rows={2}
          value={bioInput}
          onChange={(e) => setBioInput(e.target.value)}
          placeholder="Share what kind of living environment works best for you..."
          className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          className="px-5 py-2.5 text-xs font-semibold bg-[#0F1E36] hover:bg-[#162b4d] text-white rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-sky-300" />
          <span>Save Profile & Find Compatible Roommates</span>
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-xl cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
