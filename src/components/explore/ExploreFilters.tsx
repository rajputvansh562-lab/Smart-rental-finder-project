import { RotateCcw, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { ALL_FACILITIES, DESTINATION_HUBS, SUPPORTED_CITIES } from "@/data/rentalData";
import { getT } from "@/i18n/translations";
import type { Facility, GenderPolicy, PropertyType, RoomType } from "@/types/rental";
import { GENDER_POLICIES, PROPERTY_TYPES, ROOM_TYPES, oneOf } from "@/types/rental-values";
import { formatINR } from "@/utils/distance";

const DISTANCE_OPTIONS: { label: string; value: number | null }[] = [
  { label: "Any Distance", value: null },
  { label: "Within 1 km", value: 1 },
  { label: "Within 3 km", value: 3 },
  { label: "Within 5 km", value: 5 },
  { label: "Within 10 km", value: 10 },
];

/** The Explore page filters. `idPrefix` keeps field ids unique when it is shown twice. */
export function ExploreFilters({ idPrefix }: { idPrefix: string }) {
  const {
    filters,
    setFilters,
    resetFilters,
    selectedDestination,
    setSelectedDestination,
    setDestinationQuery,
    language,
  } = useApp();
  const t = getT(language);

  const togglePropertyType = (type: PropertyType) => {
    setFilters((prev) => ({
      ...prev,
      propertyTypes: prev.propertyTypes.includes(type)
        ? prev.propertyTypes.filter((t) => t !== type)
        : [...prev.propertyTypes, type],
    }));
  };

  const toggleRoomType = (room: RoomType) => {
    setFilters((prev) => ({
      ...prev,
      roomTypes: prev.roomTypes.includes(room)
        ? prev.roomTypes.filter((r) => r !== room)
        : [...prev.roomTypes, room],
    }));
  };

  const toggleFacility = (fac: Facility) => {
    setFilters((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(fac)
        ? prev.facilities.filter((f) => f !== fac)
        : [...prev.facilities, fac],
    }));
  };

  const budgetRangeInverted = filters.minBudget > filters.maxBudget;
  const effectiveMinBudget = Math.min(filters.minBudget, filters.maxBudget);
  const effectiveMaxBudget = Math.max(filters.minBudget, filters.maxBudget);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0F1E36]">
          <SlidersHorizontal className="w-4 h-4 text-sky-700" />
          <span>{t.explore.filters}</span>
        </div>
        <button
          type="button"
          onClick={resetFilters}
          className="text-xs font-semibold text-sky-700 hover:text-sky-900 inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t.explore.clearAll}</span>
        </button>
      </div>

      {/* Verified Only Filter */}
      <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs font-semibold text-emerald-900 cursor-pointer">
        <input
          type="checkbox"
          checked={filters.verifiedOnly}
          onChange={(e) => setFilters((prev) => ({ ...prev, verifiedOnly: e.target.checked }))}
          className="rounded border-emerald-400 accent-emerald-700"
        />
        <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
        <span>{t.explore.verifiedOnly}</span>
      </label>

      {/* Budget Filter */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-bold text-slate-700">Monthly Budget</p>
          <span className="text-xs font-mono font-semibold text-[#0F1E36] tabular-nums">
            Up to {formatINR(effectiveMaxBudget)}
          </span>
        </div>
        <input
          type="range"
          min={2000}
          max={20000}
          step={500}
          value={filters.maxBudget}
          onChange={(e) => {
            const nextMax = Number(e.target.value);
            setFilters((prev) => ({
              ...prev,
              maxBudget: nextMax,
              minBudget: prev.minBudget > nextMax ? nextMax : prev.minBudget,
            }));
          }}
          className="w-full accent-[#0F1E36] cursor-pointer"
        />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor={`${idPrefix}-field-1`}
              className="block text-[11px] text-slate-500 mb-1"
            >
              Min Rent (₹)
            </label>
            <input
              id={`${idPrefix}-field-1`}
              type="number"
              min={0}
              step={500}
              value={filters.minBudget}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  minBudget: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor={`${idPrefix}-field-2`}
              className="block text-[11px] text-slate-500 mb-1"
            >
              Max Rent (₹)
            </label>
            <input
              id={`${idPrefix}-field-2`}
              type="number"
              min={2000}
              step={500}
              value={filters.maxBudget}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  maxBudget: Math.max(2000, Number(e.target.value) || 20000),
                }))
              }
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
        </div>
        {budgetRangeInverted && (
          <p className="mt-1.5 text-[11px] text-amber-700 font-medium">
            Min & Max auto-aligned to {formatINR(effectiveMinBudget)} –{" "}
            {formatINR(effectiveMaxBudget)}.
          </p>
        )}
      </div>

      {/* Location Filter */}
      <div className="space-y-3 pt-4 border-t border-slate-200">
        <label htmlFor={`${idPrefix}-field-3`} className="block text-xs font-bold text-slate-700">
          Location
        </label>
        <select
          id={`${idPrefix}-field-3`}
          value={filters.city}
          onChange={(e) => {
            const nextCity = e.target.value;
            setFilters((prev) => ({ ...prev, city: nextCity }));
            if (nextCity !== "All") {
              const hub = DESTINATION_HUBS.find((h) => h.city === nextCity);
              if (hub) {
                setSelectedDestination(hub);
                setDestinationQuery(hub.shortName);
              }
            }
          }}
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="All">All Cities</option>
          {SUPPORTED_CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={filters.locality}
          onChange={(e) => setFilters((prev) => ({ ...prev, locality: e.target.value }))}
          placeholder="Area or locality (e.g. MP Nagar)"
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
        />
      </div>

      {/* Distance Filter */}
      <div className="pt-4 border-t border-slate-200">
        <p className="block text-xs font-bold text-slate-700 mb-2">
          Distance from {selectedDestination.shortName}
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {DISTANCE_OPTIONS.map((opt) => {
            const active = filters.maxDistanceKm === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, maxDistanceKm: opt.value }))}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border text-left transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0F1E36] text-white border-[#0F1E36]"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Property Type */}
      <div className="pt-4 border-t border-slate-200">
        <p className="block text-xs font-bold text-slate-700 mb-2">Property Type</p>
        <div className="space-y-1.5">
          {PROPERTY_TYPES.map((type) => (
            <label
              key={type}
              className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={filters.propertyTypes.includes(type)}
                onChange={() => togglePropertyType(type)}
                className="rounded border-slate-300 accent-[#0F1E36]"
              />
              <span>{type}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Room Type */}
      <div className="pt-4 border-t border-slate-200">
        <p className="block text-xs font-bold text-slate-700 mb-2">Room Type</p>
        <div className="space-y-1.5">
          {ROOM_TYPES.map((room) => (
            <label
              key={room}
              className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={filters.roomTypes.includes(room)}
                onChange={() => toggleRoomType(room)}
                className="rounded border-slate-300 accent-[#0F1E36]"
              />
              <span>{room}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Gender Policy */}
      <div className="pt-4 border-t border-slate-200">
        <label
          htmlFor={`${idPrefix}-field-4`}
          className="block text-xs font-bold text-slate-700 mb-2"
        >
          Accommodation Policy
        </label>
        <select
          id={`${idPrefix}-field-4`}
          value={filters.genderFilter}
          onChange={(e) =>
            setFilters((prev) => ({
              ...prev,
              genderFilter: oneOf<"All" | GenderPolicy>(
                ["All", ...GENDER_POLICIES],
                e.target.value,
                "All",
              ),
            }))
          }
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="All">All Residents</option>
          <option value="Girls Only">Girls Only</option>
          <option value="Boys Only">Boys Only</option>
          <option value="Co-Living / Any">Co-Living / Any</option>
        </select>
      </div>

      {/* Facilities */}
      <div className="pt-4 border-t border-slate-200">
        <p className="block text-xs font-bold text-slate-700 mb-2">Facilities</p>
        <div className="grid grid-cols-1 gap-1.5">
          {ALL_FACILITIES.map((fac) => (
            <label
              key={fac}
              className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={filters.facilities.includes(fac)}
                onChange={() => toggleFacility(fac)}
                className="rounded border-slate-300 accent-[#0F1E36]"
              />
              <span>{fac}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
