import { createFileRoute } from "@tanstack/react-router";
import React, { useEffect, useMemo, useState } from "react";
import { Crosshair, Filter, LayoutGrid, Map as MapIcon, Navigation, Search, X } from "lucide-react";
import { PropertyCard } from "@/components/rental/PropertyCard";
import { RentalMap } from "@/components/rental/RentalMap";
import { VoiceSearchButton } from "@/components/rental/VoiceSearchButton";
import { useApp } from "@/context/AppContext";
import { ExploreFilters } from "@/components/explore/ExploreFilters";
import { DESTINATION_HUBS, SUPPORTED_CITIES } from "@/data/rentalData";
import { getT } from "@/i18n/translations";
import type { DestinationHub, Property, SortOption } from "@/types/rental";
import { oneOf } from "@/types/rental-values";
import {
  calculateDistanceKm,
  findMatchingDestination,
  parseSearchTranscript,
} from "@/utils/distance";

function ExplorePage() {
  const {
    properties,
    searchProperties,
    filters,
    setFilters,
    resetFilters,
    selectedDestination,
    setSelectedDestination,
    destinationQuery,
    setDestinationQuery,
    navigate,
    addSearchHistory,
    language,
    showToast,
  } = useApp();
  const t = getT(language);

  const [viewMode, setViewMode] = useState<"grid" | "split">("split");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [serverProperties, setServerProperties] = useState<Property[]>(properties);

  useEffect(() => {
    setServerProperties(properties);
  }, [properties]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const result = await searchProperties({ filters, destination: selectedDestination });
      // On a network error the current list stays, filtered in the browser.
      if (result && !cancelled) setServerProperties(result);
    };
    const timer = window.setTimeout(() => void run(), 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [filters, selectedDestination, searchProperties]);

  const handleDestinationApply = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = destinationQuery.trim();
    if (!trimmed) {
      showToast("Enter a college, workplace, or locality to calculate distances.", "info");
      return;
    }

    const matched = findMatchingDestination(trimmed, DESTINATION_HUBS, properties);
    if (matched) {
      setSelectedDestination(matched);
      setDestinationQuery(matched.shortName);
      setFilters((prev) => ({ ...prev, city: matched.city, sortBy: "nearest" }));
      addSearchHistory({
        label: `Near ${matched.shortName}`,
        city: matched.city,
        destination: matched.shortName,
        maxBudget: filters.maxBudget,
      });
      showToast(`Sorted properties nearest to ${matched.shortName}.`, "success");
    } else {
      showToast(
        `No matching hub found for "${trimmed}". Select a hub below or use GPS location.`,
        "info",
      );
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported in this browser. Pick a hub below.", "info");
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const gpsHub: DestinationHub = {
          id: "gps-current",
          name: `My Current Location (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`,
          shortName: "Current GPS Location",
          city: "All",
          category: "Transit Hub",
          lat: Number(latitude.toFixed(5)),
          lng: Number(longitude.toFixed(5)),
        };
        setSelectedDestination(gpsHub);
        setDestinationQuery("Current GPS Location");
        setFilters((prev) => ({
          ...prev,
          city: "All",
          maxDistanceKm: null,
          sortBy: "nearest",
        }));
        setLocatingGps(false);
        showToast(
          "Sorted all properties by distance from your current GPS coordinates.",
          "success",
        );
      },
      () => {
        setLocatingGps(false);
        showToast("Unable to read GPS location. Select a campus or IT hub instead.", "error");
      },
      { timeout: 8000 },
    );
  };

  const handleVoiceFilter = (transcript: string) => {
    const parsed = parseSearchTranscript(
      transcript,
      DESTINATION_HUBS,
      SUPPORTED_CITIES,
      properties,
    );
    if (parsed.matchedHub) {
      setSelectedDestination(parsed.matchedHub);
      setDestinationQuery(parsed.matchedHub.shortName);
    } else if (parsed.city) {
      const hub = DESTINATION_HUBS.find((h) => h.city === parsed.city);
      if (hub) {
        setSelectedDestination(hub);
        setDestinationQuery(hub.shortName);
      }
    }
    setFilters((prev) => ({
      ...prev,
      city: parsed.city ?? prev.city,
      maxBudget: parsed.maxBudget ?? prev.maxBudget,
      propertyTypes: parsed.propertyTypes.length > 0 ? parsed.propertyTypes : prev.propertyTypes,
      facilities: parsed.facilities.length > 0 ? parsed.facilities : prev.facilities,
      genderFilter: parsed.genderFilter !== "All" ? parsed.genderFilter : prev.genderFilter,
      query: parsed.residualQuery,
      sortBy: "nearest",
    }));
  };

  const effectiveMinBudget = Math.min(filters.minBudget, filters.maxBudget);
  const effectiveMaxBudget = Math.max(filters.minBudget, filters.maxBudget);

  const filteredWithDistance = useMemo(() => {
    return serverProperties
      .map((p) => ({
        property: p,
        distanceKm: calculateDistanceKm(
          selectedDestination.lat,
          selectedDestination.lng,
          p.lat,
          p.lng,
        ),
      }))
      .filter(({ property, distanceKm }) => {
        if (filters.city !== "All" && property.city !== filters.city) return false;
        if (
          filters.locality.trim() &&
          !property.locality.toLowerCase().includes(filters.locality.trim().toLowerCase()) &&
          !property.address.toLowerCase().includes(filters.locality.trim().toLowerCase())
        ) {
          return false;
        }
        if (filters.query.trim()) {
          const q = filters.query.trim().toLowerCase();
          const match =
            property.name.toLowerCase().includes(q) ||
            property.locality.toLowerCase().includes(q) ||
            property.city.toLowerCase().includes(q) ||
            property.nearbyHub.toLowerCase().includes(q) ||
            property.description.toLowerCase().includes(q);
          if (!match) return false;
        }
        if (property.monthlyRent < effectiveMinBudget) return false;
        if (property.monthlyRent > effectiveMaxBudget) return false;
        if (filters.maxDistanceKm !== null && distanceKm > filters.maxDistanceKm) return false;
        if (
          filters.propertyTypes.length > 0 &&
          !filters.propertyTypes.includes(property.propertyType)
        ) {
          return false;
        }
        if (
          filters.roomTypes.length > 0 &&
          !filters.roomTypes.some((rt) => property.roomTypes.includes(rt))
        ) {
          return false;
        }
        if (filters.genderFilter !== "All" && property.genderAllowed !== filters.genderFilter) {
          return false;
        }
        if (
          filters.facilities.length > 0 &&
          !filters.facilities.every((f) => property.facilities.includes(f))
        ) {
          return false;
        }
        if (
          filters.verifiedOnly &&
          !(property.verificationStatus === "verified" && property.ownerVerified)
        ) {
          return false;
        }
        return true;
      })
      .toSorted((a, b) => {
        if (filters.sortBy === "rent-asc") {
          return a.property.monthlyRent - b.property.monthlyRent;
        }
        if (filters.sortBy === "rent-desc") {
          return b.property.monthlyRent - a.property.monthlyRent;
        }
        if (filters.sortBy === "rating-desc") {
          return b.property.rating - a.property.rating;
        }
        return a.distanceKm - b.distanceKm;
      });
  }, [serverProperties, filters, selectedDestination, effectiveMinBudget, effectiveMaxBudget]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Distance & Destination Header Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0F1E36] tracking-tight">{t.explore.title}</h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 tabular-nums">
              Distances calculated via lat/lng from{" "}
              <strong className="text-[#0F1E36]">{selectedDestination.name}</strong> (
              {selectedDestination.lat.toFixed(3)}, {selectedDestination.lng.toFixed(3)}).
            </p>
          </div>

          <form onSubmit={handleDestinationApply} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative">
              <Navigation className="w-4 h-4 text-sky-700 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                list="explore-hubs"
                value={destinationQuery}
                onChange={(e) => setDestinationQuery(e.target.value)}
                placeholder="Enter college, workplace, or area..."
                className="w-full sm:w-64 h-10 pl-9 pr-3 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
              />
              <datalist id="explore-hubs">
                {DESTINATION_HUBS.map((h) => (
                  <option key={h.id} value={h.shortName} />
                ))}
              </datalist>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 sm:flex-initial h-10 px-4 text-xs font-semibold bg-[#0F1E36] text-white rounded-lg hover:bg-[#162b4d] transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.explore.setDestination}
              </button>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locatingGps}
                title="Use my current GPS location"
                className="h-10 px-3 text-xs font-semibold bg-sky-50 text-[#0F1E36] border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <Crosshair className="w-3.5 h-3.5 text-sky-700" />
                <span>{locatingGps ? "Locating..." : "Use GPS"}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Quick Destination Selectors */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-500 mr-1">Popular hubs:</span>
          {DESTINATION_HUBS.map((hub) => {
            const active = selectedDestination.id === hub.id;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() => {
                  setSelectedDestination(hub);
                  setDestinationQuery(hub.shortName);
                  setFilters((prev) => ({ ...prev, city: hub.city, sortBy: "nearest" }));
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-sky-100 text-[#0F1E36] font-semibold"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {hub.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Layout: Filter Sidebar + Listings/Map */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-72 shrink-0 bg-white border border-slate-200 rounded-2xl p-5 sticky top-20 shadow-xs">
          <ExploreFilters idPrefix="explore-desktop" />
        </aside>

        {/* Mobile Filter Drawer */}
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <button
              type="button"
              aria-label="Close filters"
              className="fixed inset-0 bg-slate-950/50 cursor-default"
              onClick={() => setMobileFiltersOpen(false)}
            />
            <div className="relative w-80 max-w-full bg-white h-full overflow-y-auto p-5 z-10 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <span className="text-base font-bold text-[#0F1E36]">Filter Stays</span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ExploreFilters idPrefix="explore-mobile" />
            </div>
          </div>
        )}

        {/* Results Column */}
        <div className="flex-1 min-w-0 w-full">
          {/* Search + Sort + View Controls */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[220px]">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={filters.query}
                  onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
                  placeholder="Search by property name, locality, or landmark..."
                  className="w-full h-9 pl-9 pr-3 text-xs sm:text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                />
              </div>
              <VoiceSearchButton onTranscript={handleVoiceFilter} />
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden h-9 px-3 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Filter className="w-3.5 h-3.5" />
                <span>{t.explore.filters}</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xs font-medium text-slate-600 tabular-nums">
                {filteredWithDistance.length} {t.explore.staysFound}
              </span>

              <select
                value={filters.sortBy}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    sortBy: oneOf<SortOption>(
                      ["nearest", "rent-asc", "rent-desc", "rating-desc"],
                      e.target.value,
                      "nearest",
                    ),
                  }))
                }
                aria-label="Sort properties"
                className="h-9 px-3 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800"
              >
                <option value="nearest">Sort: Nearest First</option>
                <option value="rent-asc">Sort: Lowest Rent</option>
                <option value="rent-desc">Sort: Highest Rent</option>
                <option value="rating-desc">Sort: Highest Rated</option>
              </select>

              <div className="flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setViewMode("split")}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                    viewMode === "split" ? "bg-white text-[#0F1E36] shadow-sm" : "text-slate-600"
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>{t.explore.mapMode}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                    viewMode === "grid" ? "bg-white text-[#0F1E36] shadow-sm" : "text-slate-600"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>{t.explore.gridMode}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Map View */}
          {viewMode === "split" && (
            <div className="mb-6">
              <RentalMap
                properties={filteredWithDistance.map((item) => item.property)}
                destination={selectedDestination}
                onSelectProperty={(id) => navigate("property", id)}
                heightClass="h-[340px]"
              />
            </div>
          )}

          {/* Property Grid or Empty State */}
          {filteredWithDistance.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
              <Search className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="mt-4 text-lg font-bold text-[#0F1E36]">{t.explore.noResultsTitle}</h3>
              <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
                {t.explore.noResultsSub}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 px-5 py-2.5 text-xs font-semibold bg-[#0F1E36] text-white rounded-lg hover:bg-[#162b4d] transition-colors cursor-pointer"
              >
                {t.explore.clearAll}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredWithDistance.map(({ property, distanceKm }, idx) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  distanceKm={distanceKm}
                  destinationLabel={selectedDestination.shortName}
                  rankIndex={filters.sortBy === "nearest" ? idx : undefined}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/explore")({
  head: () => ({
    meta: [
      { title: "Explore PGs, Hostels & Rooms — Smart Rental Finder" },
      {
        name: "description",
        content:
          "Search and filter verified PGs, hostels, rental rooms and apartments by budget, distance, facilities and more.",
      },
      { property: "og:title", content: "Explore PGs, Hostels & Rooms — Smart Rental Finder" },
      {
        property: "og:description",
        content:
          "Search and filter verified PGs, hostels, rental rooms and apartments by budget, distance, facilities and more.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExplorePage,
});
