import { calculateDistanceKm as haversineKm } from "@/utils/distance";

export interface PropertyCandidate {
  id: string;
  name: string;
  city: string;
  locality: string;
  address: string;
  lat: number;
  lng: number;
  monthlyRent: number;
  propertyType: string;
  roomTypes: string[];
  genderAllowed: string;
  foodIncluded: boolean;
  facilities: string[];
  rating: number;
  reviewCount: number;
  availability: string;
  nearbyHub: string;
  computedDistanceKm?: number | undefined;
  verificationStatus?: string | undefined;
}

export interface RecommendationPreferences {
  city: string;
  locality: string;
  maxBudget: number;
  maxDistanceKm: number;
  propertyType: string;
  roomType: string;
  requiredFacilities: string[];
  foodPreference: string;
  genderPreference: string;
  destinationName?: string | undefined;
  destinationLat?: number | undefined;
  destinationLng?: number | undefined;
}
export interface ScoredCandidate {
  property: PropertyCandidate;
  distanceKm: number;
  matchPercentage: number;
  matchedFacilities: string[];
  missingFacilities: string[];
  budgetDiff: number;
  ruleReason: string;
  breakdown: {
    budgetScore: number;
    distanceScore: number;
    facilityScore: number;
    typeScore: number;
    preferenceScore: number;
  };
}

export function scoreProperties(
  properties: PropertyCandidate[],
  prefs: RecommendationPreferences,
): ScoredCandidate[] {
  const eligible = properties.filter((p) => {
    if (p.availability === "Full") return false;
    if (
      prefs.city &&
      prefs.city !== "All" &&
      (p.city || "").toLowerCase() !== prefs.city.toLowerCase()
    ) {
      return false;
    }
    if (prefs.genderPreference && prefs.genderPreference !== "Any") {
      if (prefs.genderPreference === "Female" && p.genderAllowed === "Boys Only") return false;
      if (prefs.genderPreference === "Male" && p.genderAllowed === "Girls Only") return false;
    }
    if (prefs.maxBudget > 0 && p.monthlyRent > prefs.maxBudget * 1.45) {
      return false;
    }
    return true;
  });

  const scored = eligible.map((p) => {
    const distanceKm =
      typeof prefs.destinationLat === "number" && typeof prefs.destinationLng === "number"
        ? haversineKm(prefs.destinationLat, prefs.destinationLng, p.lat, p.lng)
        : typeof p.computedDistanceKm === "number"
          ? p.computedDistanceKm
          : 2.5;

    // 1. Budget fit (28 pts)
    let budgetScore = 0;
    const budgetDiff = prefs.maxBudget - p.monthlyRent;
    if (p.monthlyRent <= prefs.maxBudget) {
      const savingsRatio = Math.min(1, budgetDiff / Math.max(1, prefs.maxBudget));
      budgetScore = 22 + savingsRatio * 6;
    } else if (p.monthlyRent <= prefs.maxBudget * 1.15) {
      budgetScore = 13;
    } else {
      budgetScore = 4;
    }

    // 2. Commute distance fit (25 pts)
    let distanceScore = 0;
    if (distanceKm <= prefs.maxDistanceKm) {
      const proximityRatio = 1 - distanceKm / Math.max(0.5, prefs.maxDistanceKm);
      distanceScore = 15 + proximityRatio * 10;
    } else if (distanceKm <= prefs.maxDistanceKm * 1.6) {
      distanceScore = 8;
    } else {
      distanceScore = 2;
    }

    // 3. Facilities fit (22 pts)
    const reqFacs = Array.isArray(prefs.requiredFacilities) ? prefs.requiredFacilities : [];
    const pFacs = Array.isArray(p.facilities) ? p.facilities : [];
    const matchedFacilities = reqFacs.filter((f) =>
      pFacs.some((pf) => pf.toLowerCase() === f.toLowerCase()),
    );
    const missingFacilities = reqFacs.filter(
      (f) => !pFacs.some((pf) => pf.toLowerCase() === f.toLowerCase()),
    );
    const facilityScore =
      reqFacs.length === 0 ? 20 : (matchedFacilities.length / reqFacs.length) * 22;

    // 4. Property type & Room sharing fit (15 pts)
    let typeScore = 0;
    const pRoomTypes = Array.isArray(p.roomTypes) ? p.roomTypes : [];
    const matchesPropertyType =
      !prefs.propertyType || prefs.propertyType === "Any" || p.propertyType === prefs.propertyType;
    const matchesRoomType =
      !prefs.roomType ||
      prefs.roomType === "Any" ||
      pRoomTypes.some((rt) => rt.toLowerCase() === prefs.roomType.toLowerCase());
    if (matchesPropertyType) typeScore += 7;
    if (matchesRoomType) typeScore += 8;

    // 5. Location (locality/hub), Food & Rating fit (10 pts)
    let preferenceScore = ((p.rating || 4.2) / 5) * 3.5;
    const locQuery = (prefs.locality || "").trim().toLowerCase();
    const destQuery = (prefs.destinationName || "").trim().toLowerCase();
    const pLocality = (p.locality || "").toLowerCase();
    const pHub = (p.nearbyHub || "").toLowerCase();

    const localityMatched = Boolean(
      locQuery &&
      (pLocality.includes(locQuery) || (p.address || "").toLowerCase().includes(locQuery)),
    );
    const hubMatched = Boolean(destQuery && (pHub.includes(destQuery) || destQuery.includes(pHub)));
    if (localityMatched) preferenceScore += 3.5;
    else if (hubMatched) preferenceScore += 2.5;
    else if (!locQuery) preferenceScore += 1.5;

    if (prefs.foodPreference === "Food Included") {
      preferenceScore += p.foodIncluded ? 3 : 0;
    } else if (prefs.foodPreference === "Self-Cooking / Optional") {
      preferenceScore += !p.foodIncluded ? 2.5 : 1.5;
    } else {
      preferenceScore += 2;
    }

    const total = Math.round(
      Math.min(
        99,
        Math.max(35, budgetScore + distanceScore + facilityScore + typeScore + preferenceScore),
      ),
    );

    const destLabel = prefs.destinationName || p.nearbyHub || p.city;
    const budgetPhrase =
      budgetDiff >= 0
        ? `fits your ₹${prefs.maxBudget.toLocaleString("en-IN")} budget at ₹${p.monthlyRent.toLocaleString("en-IN")}/mo (saving ₹${budgetDiff.toLocaleString("en-IN")})`
        : `is ₹${Math.abs(budgetDiff).toLocaleString("en-IN")} above your cap at ₹${p.monthlyRent.toLocaleString("en-IN")}/mo`;
    const distPhrase = `${distanceKm} km from ${destLabel} in ${p.locality}, ${p.city}`;
    const roomPhrase =
      prefs.roomType && prefs.roomType !== "Any"
        ? matchesRoomType
          ? `offers your preferred ${prefs.roomType} (${p.propertyType})`
          : `offers ${pRoomTypes.join("/")} (${p.propertyType})`
        : `offers ${pRoomTypes.join("/")} (${p.propertyType})`;
    const facPhrase =
      matchedFacilities.length > 0
        ? `includes ${matchedFacilities.slice(0, 4).join(", ")}`
        : pFacs.length > 0
          ? `provides ${pFacs.slice(0, 3).join(", ")}`
          : "covers essential stay amenities";
    const missingNote =
      missingFacilities.length > 0 ? ` Missing: ${missingFacilities.join(", ")}.` : "";

    return {
      property: p,
      distanceKm,
      matchPercentage: total,
      matchedFacilities,
      missingFacilities,
      budgetDiff,
      ruleReason: `This stay ${budgetPhrase} and sits ${distPhrase}. It ${roomPhrase} and ${facPhrase}.${missingNote}`,
      breakdown: {
        budgetScore: Math.round(budgetScore),
        distanceScore: Math.round(distanceScore),
        facilityScore: Math.round(facilityScore),
        typeScore: Math.round(typeScore),
        preferenceScore: Math.round(preferenceScore),
      },
    };
  });

  return scored
    .toSorted((a, b) => {
      if (b.matchPercentage !== a.matchPercentage) return b.matchPercentage - a.matchPercentage;
      if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
      return a.property.monthlyRent - b.property.monthlyRent;
    })
    .slice(0, 6);
}
