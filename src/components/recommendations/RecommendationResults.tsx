import { Check, GitCompareArrows, Heart, MapPin, Navigation, ShieldCheck, Sparkles } from 'lucide-react';
import { PropertyImage } from '@/components/rental/PropertyImage';
import { useApp } from '@/context/AppContext';
import type { RecommendationResponse } from '@/types/rental';
import { formatINR } from '@/utils/distance';

interface RecommendationResultsProps {
  loading: boolean;
  result: RecommendationResponse | null;
}

/** The ranked matches, each with its score, reasons and quick actions. */
export function RecommendationResults({ loading, result }: RecommendationResultsProps) {
  const { properties, navigate, favorites, toggleFavorite, compareIds, toggleCompare } = useApp();

  return (
    <div className="lg:col-span-7 space-y-5">
      {loading && (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-white border border-slate-200 rounded-2xl p-5 animate-pulse flex gap-4"
            >
              <div className="w-36 h-28 bg-slate-200 rounded-xl shrink-0" />
              <div className="flex-1 space-y-3">
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="h-5 bg-slate-200 rounded w-2/3" />
                <div className="h-4 bg-slate-100 rounded w-full" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !result && (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <Sparkles className="w-10 h-10 text-sky-600 mx-auto" />
          <h3 className="mt-4 text-lg font-bold text-[#0F1E36]">
            Ready to rank your best stays
          </h3>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            Adjust your city, commute destination, budget, room type, and must-have amenities on
            the left, then click <strong>Generate Smart Recommendations</strong>.
          </p>
        </div>
      )}

      {!loading && result && (
        <>
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0F1E36]">
                Recommended Matches ({result.recommendations.length})
              </h2>
              <span className="text-xs font-semibold text-sky-700">
                {result.source === 'gemini'
                  ? 'Powered by Gemini AI'
                  : 'Weighted Scoring Engine'}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{result.summary}</p>
          </div>

          {result.recommendations.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <p className="text-base font-bold text-[#0F1E36]">No exact matches found</p>
              <p className="mt-1.5 text-sm text-slate-600">
                No available properties satisfied all constraints. Try increasing your budget
                ceiling or choosing “All Cities”.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {result.recommendations.map((rec, idx) => {
                const prop = properties.find((p) => p.id === rec.propertyId);
                if (!prop) return null;
                const isFav = favorites.includes(prop.id);
                const isComp = compareIds.includes(prop.id);

                const metrics = rec.breakdown
                  ? [
                      { label: 'Budget', score: rec.breakdown.budgetScore, max: 28 },
                      { label: 'Distance', score: rec.breakdown.distanceScore, max: 25 },
                      { label: 'Facilities', score: rec.breakdown.facilityScore, max: 22 },
                      { label: 'Room Type', score: rec.breakdown.typeScore, max: 15 },
                      { label: 'Location & Food', score: rec.breakdown.preferenceScore, max: 10 },
                    ]
                  : [];

                return (
                  <article
                    key={rec.propertyId}
                    className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-5 hover:shadow-lg hover:border-sky-200 transition-all duration-200 animate-fade-up"
                  >
                    <div className="sm:w-48 aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 shrink-0 relative">
                      <PropertyImage
                        src={prop.images[0]}
                        alt={prop.name}
                        className="w-full h-full object-cover"
                      />
                      {idx === 0 && (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#0F1E36]/90 text-white text-[10px] font-bold">
                          #1 Top Pick
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-sky-700 tabular-nums">
                            {rec.matchPercentage}% Match
                          </span>
                          {prop.verificationStatus === 'verified' && prop.ownerVerified && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Verified
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-base font-extrabold text-[#0F1E36] tabular-nums">
                          {formatINR(prop.monthlyRent)}/mo
                        </span>
                      </div>

                      <h3 className="mt-1 text-lg font-bold text-[#0F1E36] truncate">
                        {prop.name}
                      </h3>

                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-sky-700" />
                          {prop.locality}, {prop.city}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Navigation className="w-3.5 h-3.5 text-[#0F1E36]" />
                          ~{rec.distanceKm} km away
                        </span>
                        <span className="text-slate-500">
                          {prop.propertyType} · {prop.roomTypes.join(' / ')}
                        </span>
                      </div>

                      {/* Clear AI Explanation */}
                      <div className="mt-3 p-3 rounded-xl bg-sky-50/70 border border-sky-100">
                        <p className="text-[11px] font-bold text-sky-900 uppercase tracking-wide mb-1">
                          Why this matches your requirements
                        </p>
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {rec.reason}
                        </p>
                        {rec.highlights && rec.highlights.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold text-[#0F1E36]">
                            {rec.highlights.map((hl, i) => (
                              <span key={i} className="inline-flex items-center gap-1">
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>{hl}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* 5-Pillar Score Breakdown */}
                      {metrics.length > 0 && (
                        <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-2">
                          {metrics.map((m) => {
                            const pct = Math.min(100, Math.round((m.score / m.max) * 100));
                            return (
                              <div key={m.label} className="bg-slate-50 rounded-lg px-2 py-1.5 border border-slate-100">
                                <div className="flex items-center justify-between text-[10px] text-slate-600">
                                  <span className="truncate">{m.label}</span>
                                  <span className="font-mono font-bold text-[#0F1E36] tabular-nums">
                                    {pct}%
                                  </span>
                                </div>
                                <div className="mt-1 h-1 bg-slate-200 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-sky-600 rounded-full"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <p className="mt-2.5 text-xs text-slate-500">
                        <strong>Facilities:</strong> {prop.facilities.slice(0, 6).join(' · ')}
                      </p>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigate('property', prop.id)}
                          className="px-4 py-2 text-xs font-semibold bg-[#0F1E36] text-white rounded-lg hover:bg-[#162b4d] cursor-pointer"
                        >
                          View Details
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCompare(prop.id)}
                          className={`px-3 py-2 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
                            isComp
                              ? 'bg-sky-50 border-sky-400 text-sky-900'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <GitCompareArrows className="w-3.5 h-3.5" />
                          <span>{isComp ? 'Comparing' : 'Compare'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(prop.id)}
                          className={`px-3 py-2 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
                            isFav
                              ? 'bg-rose-50 border-rose-200 text-rose-700'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-600' : ''}`} />
                          <span>{isFav ? 'Saved' : 'Save'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
