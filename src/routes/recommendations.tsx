import { createFileRoute } from '@tanstack/react-router';
import React, { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Check, Crosshair, Sparkles } from 'lucide-react';
import { RecommendationResults } from '@/components/recommendations/RecommendationResults';
import { useApp } from '@/context/AppContext';
import { ALL_FACILITIES, DESTINATION_HUBS, SUPPORTED_CITIES } from '@/data/rentalData';
import { recommendProperties } from '@/lib/ai.functions';
import type {
  Facility,
  PropertyType,
  RecommendationPreferences,
  RecommendationResponse,
  RoomType,
} from '@/types/rental';
import { PROPERTY_TYPES, ROOM_TYPES, oneOf } from '@/types/rental-values';
import { findMatchingDestination, formatINR } from '@/utils/distance';

function RecommendationsPage() {
  const {
    properties,
    selectedDestination,
    user,
    showToast,
  } = useApp();

  const [prefs, setPrefs] = useState<RecommendationPreferences>({
    city: user?.preferredCity || 'Bhopal',
    locality: '',
    maxBudget: user?.monthlyBudget || 9500,
    maxDistanceKm: 5,
    propertyType: 'Any',
    roomType: 'Any',
    requiredFacilities: ['Wi-Fi', 'Food Included', 'Security'],
    foodPreference: 'Food Included',
    genderPreference: 'Any',
    destinationName: user?.collegeOrCompany || selectedDestination.shortName,
    destinationLat: selectedDestination.lat,
    destinationLng: selectedDestination.lng,
  });

  const fetchRecommendations = useServerFn(recommendProperties);
  const [usingCustomGps, setUsingCustomGps] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RecommendationResponse | null>(null);

  const toggleFacility = (fac: Facility) => {
    setPrefs((prev) => ({
      ...prev,
      requiredFacilities: prev.requiredFacilities.includes(fac)
        ? prev.requiredFacilities.filter((f) => f !== fac)
        : [...prev.requiredFacilities, fac],
    }));
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      showToast('Browser geolocation is unavailable. Pick a college or hub below.', 'info');
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setUsingCustomGps(true);
        setPrefs((prev) => ({
          ...prev,
          city: 'All',
          destinationName: `My Current Location (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`,
          destinationLat: latitude,
          destinationLng: longitude,
        }));
        setLocatingGps(false);
        showToast('Current GPS coordinates locked for distance ranking.', 'success');
      },
      () => {
        setLocatingGps(false);
        showToast('Location permission denied. Select a campus or IT hub instead.', 'error');
      },
      { timeout: 8000 }
    );
  };

  const handleDestinationInputChange = (val: string) => {
    setUsingCustomGps(false);
    const matched = findMatchingDestination(val, DESTINATION_HUBS, properties);
    setPrefs((prev) => ({
      ...prev,
      destinationName: val,
      ...(matched
        ? {
            city: prev.city === 'All' ? 'All' : matched.city,
            destinationLat: matched.lat,
            destinationLng: matched.lng,
          }
        : {}),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    let destLat = prefs.destinationLat ?? selectedDestination.lat;
    let destLng = prefs.destinationLng ?? selectedDestination.lng;
    let destLabel = prefs.destinationName || selectedDestination.shortName;
    let effectiveCity = prefs.city;

    if (!usingCustomGps) {
      const matchedHub =
        findMatchingDestination(prefs.destinationName, DESTINATION_HUBS, properties) ||
        (prefs.city !== 'All' ? DESTINATION_HUBS.find((h) => h.city === prefs.city) : undefined) ||
        selectedDestination;

      destLat = matchedHub.lat;
      destLng = matchedHub.lng;
      destLabel = matchedHub.shortName;
      if (effectiveCity !== 'All' && matchedHub.city && matchedHub.city !== effectiveCity) {
        effectiveCity = matchedHub.city;
        setPrefs((prev) => ({ ...prev, city: matchedHub.city }));
      }
    }

    const payloadPrefs = {
      ...prefs,
      city: effectiveCity,
      destinationName: destLabel,
      destinationLat: destLat,
      destinationLng: destLng,
    };

    try {
      const data = await fetchRecommendations({ data: { preferences: payloadPrefs } });
      setResult(data);
      if (data.recommendations.length === 0) {
        showToast('No strict matches found. Try increasing budget or distance.', 'info');
      } else {
        showToast(
          `Generated ${data.recommendations.length} personalized recommendations.`,
          'success'
        );
      }
    } catch {
      showToast('Unable to reach recommendation service. Please retry.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="max-w-3xl mb-8 animate-fade-up">
        <p className="text-xs font-semibold text-sky-700 tracking-wide">
          AI Smart Recommendations
        </p>
        <h1 className="mt-1.5 text-3xl sm:text-4xl font-bold text-[#0F1E36] tracking-tight [text-wrap:balance]">
          Personalized Rental Matches Powered by Gemini
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600">
          Evaluates every stay transparently across monthly budget, lat/lng commute distance,
          locality fit, room-sharing type, and must-have facilities—with clear explanations for
          every pick.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Preference Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs"
        >
          <h2 className="text-lg font-bold text-[#0F1E36] pb-3 border-b border-slate-100">
            Your Stay Requirements
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="recommendations-field-1" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Preferred City
              </label>
              <select id="recommendations-field-1"
                value={prefs.city}
                onChange={(e) => {
                  const nextCity = e.target.value;
                  setUsingCustomGps(false);
                  const cityHub = DESTINATION_HUBS.find((h) => h.city === nextCity);
                  setPrefs((prev) => ({
                    ...prev,
                    city: nextCity,
                    destinationName: cityHub ? cityHub.shortName : prev.destinationName,
                    destinationLat: cityHub ? cityHub.lat : prev.destinationLat,
                    destinationLng: cityHub ? cityHub.lng : prev.destinationLng,
                  }));
                }}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="All">All Cities</option>
                {SUPPORTED_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="recommendations-field-2" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Preferred Locality (Optional)
              </label>
              <input id="recommendations-field-2"
                type="text"
                value={prefs.locality}
                onChange={(e) => setPrefs((prev) => ({ ...prev, locality: e.target.value }))}
                placeholder="e.g. MP Nagar, Kothrud"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <p className="block text-xs font-semibold text-slate-700">
                College / Workplace Destination
              </p>
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={locatingGps}
                className="text-[11px] font-semibold text-sky-700 hover:text-sky-900 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Crosshair className="w-3 h-3" />
                <span>{locatingGps ? 'Locating...' : 'Use GPS Location'}</span>
              </button>
            </div>
            <input
              type="text"
              list="ai-hubs"
              value={prefs.destinationName}
              onChange={(e) => handleDestinationInputChange(e.target.value)}
              placeholder="e.g. MANIT Bhopal, Hinjewadi IT Park"
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
            <datalist id="ai-hubs">
              {DESTINATION_HUBS.map((h) => (
                <option key={h.id} value={h.shortName} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between mb-1.5">
                <p className="text-xs font-semibold text-slate-700">Monthly Budget</p>
                <span className="text-xs font-mono font-bold text-[#0F1E36] tabular-nums">
                  {formatINR(prefs.maxBudget)}
                </span>
              </div>
              <input
                type="range"
                min={5000}
                max={20000}
                step={500}
                value={prefs.maxBudget}
                onChange={(e) =>
                  setPrefs((prev) => ({ ...prev, maxBudget: Number(e.target.value) }))
                }
                className="w-full accent-[#0F1E36] cursor-pointer"
              />
            </div>

            <div>
              <label htmlFor="recommendations-field-3" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Max Acceptable Distance
              </label>
              <select id="recommendations-field-3"
                value={prefs.maxDistanceKm}
                onChange={(e) =>
                  setPrefs((prev) => ({ ...prev, maxDistanceKm: Number(e.target.value) }))
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value={1}>Within 1 km</option>
                <option value={2}>Within 2 km</option>
                <option value={3}>Within 3 km</option>
                <option value={5}>Within 5 km</option>
                <option value={10}>Within 10 km</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="recommendations-field-4" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Property Type
              </label>
              <select id="recommendations-field-4"
                value={prefs.propertyType}
                onChange={(e) =>
                  setPrefs((prev) => ({
                    ...prev,
                    propertyType: oneOf<'Any' | PropertyType>(['Any', ...PROPERTY_TYPES], e.target.value, 'Any'),
                  }))
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Any">Any Type</option>
                <option value="PG">PG</option>
                <option value="Hostel">Hostel</option>
                <option value="Rental Room">Rental Room</option>
                <option value="Apartment">Apartment</option>
              </select>
            </div>

            <div>
              <label htmlFor="recommendations-field-5" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Room Sharing
              </label>
              <select id="recommendations-field-5"
                value={prefs.roomType}
                onChange={(e) =>
                  setPrefs((prev) => ({
                    ...prev,
                    roomType: oneOf<'Any' | RoomType>(['Any', ...ROOM_TYPES], e.target.value, 'Any'),
                  }))
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Any">Any Sharing</option>
                <option value="Single Sharing">Single Sharing</option>
                <option value="Double Sharing">Double Sharing</option>
                <option value="Triple Sharing">Triple Sharing</option>
                <option value="Private Room">Private Room</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="recommendations-field-6" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Food Preference
              </label>
              <select id="recommendations-field-6"
                value={prefs.foodPreference}
                onChange={(e) =>
                  setPrefs((prev) => ({
                    ...prev,
                    foodPreference: oneOf<RecommendationPreferences['foodPreference']>(
                      ['Any', 'Food Included', 'Self-Cooking / Optional'],
                      e.target.value,
                      'Any',
                    ),
                  }))
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Any">No Preference</option>
                <option value="Food Included">Food / Mess Included</option>
                <option value="Self-Cooking / Optional">Self-Cooking / Optional</option>
              </select>
            </div>

            <div>
              <label htmlFor="recommendations-field-7" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Gender Preference
              </label>
              <select id="recommendations-field-7"
                value={prefs.genderPreference}
                onChange={(e) =>
                  setPrefs((prev) => ({
                    ...prev,
                    genderPreference: oneOf<RecommendationPreferences['genderPreference']>(
                      ['Any', 'Male', 'Female'],
                      e.target.value,
                      'Any',
                    ),
                  }))
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Any">Any / Co-Living</option>
                <option value="Female">Girls / Women Accommodation</option>
                <option value="Male">Boys / Men Accommodation</option>
              </select>
            </div>
          </div>

          <div>
            <p className="block text-xs font-semibold text-slate-700 mb-2">
              Required Facilities
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ALL_FACILITIES.map((fac) => {
                const selected = prefs.requiredFacilities.includes(fac);
                return (
                  <button
                    key={fac}
                    type="button"
                    onClick={() => toggleFacility(fac)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#0F1E36] text-white border-[#0F1E36]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" />}
                    <span>{fac}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-5 bg-[#0F1E36] hover:bg-[#162b4d] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-sky-300" />
            <span>{loading ? 'Analyzing Properties...' : 'Generate Smart Recommendations'}</span>
          </button>
        </form>

        <RecommendationResults loading={loading} result={result} />
      </div>
    </div>
  );
}

export const Route = createFileRoute('/recommendations')({
  head: () => ({
    meta: [
      { title: 'AI Smart Recommendations — Smart Rental Finder' },
      { name: 'description', content: 'Tell us your budget, destination and must-haves and get AI-ranked rental matches with clear reasons.' },
      { property: 'og:title', content: 'AI Smart Recommendations — Smart Rental Finder' },
      { property: 'og:description', content: 'Tell us your budget, destination and must-haves and get AI-ranked rental matches with clear reasons.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: RecommendationsPage,
});
