import type { PropertyCandidate } from "@/lib/ai-recommend.server";
import { calculateDistanceKm as haversineKm } from "@/utils/distance";

export type ChatPropertyCandidate = PropertyCandidate;

export interface ChatHistoryTurn {
  role: "user" | "assistant";
  text: string;
}

const KNOWN_CAMPUS_COORDS: Array<{
  keywords: string[];
  label: string;
  city: string;
  lat: number;
  lng: number;
}> = [
  {
    keywords: ["tit college", "tit bhopal", "technocrats", "anand nagar", "tit "],
    label: "TIT College Bhopal",
    city: "Bhopal",
    lat: 23.2554,
    lng: 77.4982,
  },
  {
    keywords: ["manit", "maulana azad", "tt nagar"],
    label: "MANIT Bhopal",
    city: "Bhopal",
    lat: 23.2145,
    lng: 77.4085,
  },
  {
    keywords: ["aiims", "saket nagar"],
    label: "AIIMS Bhopal",
    city: "Bhopal",
    lat: 23.2072,
    lng: 77.4608,
  },
  {
    keywords: ["lnct", "raisen road"],
    label: "LNCT Bhopal",
    city: "Bhopal",
    lat: 23.2512,
    lng: 77.5236,
  },
  { keywords: ["mp nagar"], label: "MP Nagar Zone II", city: "Bhopal", lat: 23.2332, lng: 77.4343 },
  { keywords: ["hinjewadi"], label: "Hinjewadi IT Park", city: "Pune", lat: 18.5913, lng: 73.7389 },
  {
    keywords: ["mit-wpu", "mit pune", "kothrud"],
    label: "MIT-WPU Pune",
    city: "Pune",
    lat: 18.5186,
    lng: 73.8147,
  },
  {
    keywords: ["koramangala"],
    label: "Koramangala Bengaluru",
    city: "Bengaluru",
    lat: 12.9352,
    lng: 77.6245,
  },
  {
    keywords: ["electronic city", "e-city"],
    label: "Electronic City",
    city: "Bengaluru",
    lat: 12.8452,
    lng: 77.6602,
  },
  {
    keywords: ["vijay nagar"],
    label: "Vijay Nagar Indore",
    city: "Indore",
    lat: 22.7533,
    lng: 75.8937,
  },
  {
    keywords: ["bhawarkua", "davv"],
    label: "Bhawarkua Indore",
    city: "Indore",
    lat: 22.6889,
    lng: 75.8691,
  },
  {
    keywords: ["north campus", "du ", "kamla nagar", "hansraj", "mukherjee nagar"],
    label: "DU North Campus",
    city: "Delhi",
    lat: 28.6882,
    lng: 77.2099,
  },
];

export function parseNaturalQueryAndFilter(
  latestMessage: string,
  history: ChatHistoryTurn[],
  properties: ChatPropertyCandidate[],
  destinationLat?: number,
  destinationLng?: number,
  destinationName?: string,
) {
  const recentUserTexts = history
    .filter((h) => h.role === "user")
    .slice(-4)
    .map((h) => h.text);
  const lastAssistantText =
    history.findLast((h) => h.role === "assistant")?.text.toLowerCase() ?? "";

  const latestLower = latestMessage.toLowerCase().trim();
  const isFreshSearchQuery =
    /(?:find|search|show|looking for|need|pg|hostel|flat|apartment|room|under|below|bhopal|indore|pune|bengaluru|delhi|खोज|चाहिए|दिखाएं)/i.test(
      latestLower,
    ) && latestLower.split(/\s+/).length >= 4;

  const effectiveQuery = isFreshSearchQuery
    ? latestMessage
    : [...recentUserTexts.slice(-2), latestMessage].join(" ");
  const q = effectiveQuery.toLowerCase();

  // Extract budget (e.g., "under 6000", "below ₹8,500", "8k", "under 10000")
  let maxBudget: number | null = null;
  const budgetMatch = q.match(
    /(?:under|below|less than|within|max|budget|upto|up to|₹|rs\.?|से कम|अंदर|में)\s*₹?\s*(\d[\d,]*)\s*(k)?/i,
  );
  if (budgetMatch?.[1]) {
    const rawNum = Number(budgetMatch[1].replace(/,/g, ""));
    maxBudget = budgetMatch[2] ? rawNum * 1000 : rawNum;
  } else {
    const kMatch = q.match(/(\d+)\s*k\b/i);
    if (kMatch?.[1]) {
      maxBudget = Number(kMatch[1]) * 1000;
    }
  }

  // Detect specific campus / hub reference
  let matchedCampus: (typeof KNOWN_CAMPUS_COORDS)[number] | null = null;
  for (const hub of KNOWN_CAMPUS_COORDS) {
    if (hub.keywords.some((kw) => q.includes(kw))) {
      matchedCampus = hub;
      break;
    }
  }

  // Extract city
  const cities = ["bhopal", "indore", "pune", "bengaluru", "bangalore", "delhi"];
  let cityFilter: string | null = matchedCampus ? matchedCampus.city.toLowerCase() : null;
  if (!cityFilter) {
    for (const c of cities) {
      if (q.includes(c)) {
        cityFilter = c === "bangalore" ? "bengaluru" : c;
        break;
      }
    }
  }

  // Extract property type
  let typeFilter: string | null = null;
  if (q.includes("hostel") || q.includes("हॉस्टल")) typeFilter = "Hostel";
  else if (q.includes("apartment") || q.includes("flat") || q.includes("1bhk"))
    typeFilter = "Apartment";
  else if (q.includes("rental room") || q.includes("private room") || q.includes("studio"))
    typeFilter = "Rental Room";
  else if (q.includes("pg") || q.includes("paying guest") || q.includes("पीजी")) typeFilter = "PG";

  // Extract gender
  let genderFilter: string | null = null;
  if (
    q.includes("girl") ||
    q.includes("women") ||
    q.includes("female") ||
    q.includes("लड़कियों") ||
    q.includes("गर्ल्स")
  ) {
    genderFilter = "Girls Only";
  } else if (
    q.includes("boy") ||
    q.includes("men") ||
    q.includes("male") ||
    q.includes("लड़कों") ||
    q.includes("बॉयज")
  ) {
    genderFilter = "Boys Only";
  }

  // Extract desired facilities
  const facilityKeywords: Array<[string[], string]> = [
    [["wi-fi", "wifi", "internet", "वाई-फाई"], "Wi-Fi"],
    [["food", "mess", "meal", "tiffin", "खाना", "भोजन"], "Food Included"],
    [["ac", "air condition", "एसी"], "AC"],
    [["laundry", "washing", "लॉन्ड्री"], "Laundry"],
    [["parking", "bike", "पार्किंग"], "Parking"],
    [["security", "guard", "safe", "सुरक्षा"], "Security"],
    [["cctv", "camera"], "CCTV"],
    [["power", "backup", "inverter"], "Power Backup"],
    [["attached", "bathroom", "washroom"], "Attached Bathroom"],
    [["furnished", "bed", "desk"], "Furnished Room"],
  ];
  const requestedFacilities: string[] = [];
  for (const [keywords, fac] of facilityKeywords) {
    if (keywords.some((kw) => q.includes(kw))) {
      requestedFacilities.push(fac);
    }
  }

  // Handle conversational follow-up answers like "Yes, both", "Yes", "Haan dono", "No preference"
  const assistantAskedFoodWifi =
    lastAssistantText.includes("food and wi-fi") ||
    lastAssistantText.includes("food & wi-fi") ||
    lastAssistantText.includes("खाना और wi-fi");
  const userConfirmedBoth =
    assistantAskedFoodWifi &&
    /^(yes|yep|yeah|sure|both|yes,\s*both|haan|dono|हाँ|दोनों|of course|definitely)/i.test(
      latestLower,
    );
  const userSkippedExtras =
    assistantAskedFoodWifi &&
    /(show all|no preference|either|any|skip|not required|doesn't matter)/i.test(latestLower);

  if (userConfirmedBoth) {
    if (!requestedFacilities.includes("Food Included")) requestedFacilities.push("Food Included");
    if (!requestedFacilities.includes("Wi-Fi")) requestedFacilities.push("Wi-Fi");
  }

  const verifiedOnly = q.includes("verified") || q.includes("सत्यापित");

  const refLat = matchedCampus?.lat ?? destinationLat;
  const refLng = matchedCampus?.lng ?? destinationLng;
  const refLabel = matchedCampus?.label || destinationName || "your destination";

  const scored = properties
    .filter((p) => p.availability !== "Full")
    .map((p) => {
      const dist =
        typeof refLat === "number" && typeof refLng === "number"
          ? haversineKm(refLat, refLng, p.lat, p.lng)
          : typeof p.computedDistanceKm === "number"
            ? p.computedDistanceKm
            : 2.5;

      let score = 50;
      const pCity = (p.city || "").toLowerCase();
      const pLocality = (p.locality || "").toLowerCase();
      const pHub = (p.nearbyHub || "").toLowerCase();
      const pFacilities = Array.isArray(p.facilities) ? p.facilities : [];

      if (cityFilter) {
        if (pCity === cityFilter) score += 25;
        else score -= 45;
      }
      if (maxBudget !== null) {
        if (p.monthlyRent <= maxBudget) score += 25;
        else if (p.monthlyRent <= maxBudget * 1.15) score += 4;
        else score -= 45;
      }
      if (typeFilter) {
        if (p.propertyType === typeFilter) score += 15;
        else score -= 12;
      }
      if (genderFilter) {
        if (p.genderAllowed === genderFilter) score += 20;
        else if (p.genderAllowed === "Co-Living / Any") score += 2;
        else score -= 50;
      }
      if (verifiedOnly) {
        if (p.verificationStatus === "verified") score += 15;
        else score -= 25;
      }
      if (requestedFacilities.length > 0) {
        const matchedCount = requestedFacilities.filter((f) => pFacilities.includes(f)).length;
        if (matchedCount === requestedFacilities.length) score += 22;
        else score += (matchedCount / requestedFacilities.length) * 14 - 8;
      }
      if (matchedCampus && pHub.includes(matchedCampus.label.toLowerCase())) {
        score += 24;
      } else if ((pLocality && q.includes(pLocality)) || (pHub && q.includes(pHub))) {
        score += 18;
      }
      if (q.includes("near") || q.includes("close") || q.includes("पास") || matchedCampus) {
        score += Math.max(0, 12 - dist * 2);
      }
      if (q.includes("cheap") || q.includes("affordable") || q.includes("सस्ता")) {
        score += Math.max(0, (15000 - p.monthlyRent) / 1000);
      }

      const matchedFacs = requestedFacilities.filter((f) => pFacilities.includes(f));
      const reasonParts: string[] = [];
      if (maxBudget !== null && p.monthlyRent <= maxBudget) {
        reasonParts.push(
          `fits your ₹${maxBudget.toLocaleString("en-IN")} budget at ₹${p.monthlyRent.toLocaleString("en-IN")}/mo`,
        );
      } else {
        reasonParts.push(`listed at ₹${p.monthlyRent.toLocaleString("en-IN")}/mo`);
      }
      reasonParts.push(`only ${dist} km from ${refLabel}`);
      if (matchedFacs.length > 0) {
        reasonParts.push(`includes ${matchedFacs.join(" & ")}`);
      } else if (p.foodIncluded && pFacilities.includes("Wi-Fi")) {
        reasonParts.push("includes Food & Wi-Fi");
      }
      if (p.verificationStatus === "verified") {
        reasonParts.push("verified stay");
      }

      return {
        property: p,
        distanceKm: dist,
        score,
        reason: `Matches because it ${reasonParts.join(", ")}.`,
      };
    })
    .filter((item) => item.score >= 45)
    .toSorted((a, b) => {
      // Sort primarily by distance when proximity/campus is mentioned and scores are close, otherwise by score then distance
      if (
        Math.abs(b.score - a.score) <= 10 &&
        (q.includes("near") || matchedCampus || userConfirmedBoth)
      ) {
        return a.distanceKm - b.distanceKm;
      }
      if (b.score !== a.score) return b.score - a.score;
      return a.distanceKm - b.distanceKm;
    })
    .slice(0, 4);

  // Determine whether a follow-up question adds value before listing cards
  const isSpecificEnough =
    requestedFacilities.length > 0 ||
    userConfirmedBoth ||
    userSkippedExtras ||
    history.some((h) => h.role === "assistant" && h.text.includes("?")) ||
    q.includes("cheap") ||
    q.includes("cheapest") ||
    q.includes("ac") ||
    q.includes("all");

  const shouldAskFoodWifiFollowUp = scored.length > 0 && !isSpecificEnough;

  return {
    matches: scored,
    refLabel,
    shouldAskFoodWifiFollowUp,
    userConfirmedBoth,
    parsed: { maxBudget, cityFilter, typeFilter, genderFilter, requestedFacilities },
  };
}
