import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { parseNaturalQueryAndFilter } from "@/lib/ai-chat.server";
import { generateJsonText, RENTAL_AI_MODEL } from "@/lib/ai-gateway.server";
import {
  scoreProperties,
  type PropertyCandidate,
  type ScoredCandidate,
} from "@/lib/ai-recommend.server";
import { getOptionalViewer } from "@/lib/rental-db.server";
import type { RecommendationResponse, RentMateMatchedItem } from "@/types/rental";
import { stringList } from "@/types/rental-values";

/** Listings the caller may see, in the compact shape the scoring code reads. */
async function loadCandidates(): Promise<PropertyCandidate[]> {
  const { db } = await getOptionalViewer();
  const { data } = await db.from("properties").select("*");
  return (data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    city: p.city,
    locality: p.locality,
    address: p.address,
    lat: p.lat,
    lng: p.lng,
    monthlyRent: p.monthly_rent,
    propertyType: p.property_type,
    roomTypes: stringList(p.room_types),
    genderAllowed: p.gender_allowed,
    foodIncluded: p.food_included,
    facilities: stringList(p.facilities),
    rating: p.rating,
    reviewCount: p.review_count,
    availability: p.availability,
    nearbyHub: p.nearby_hub,
    verificationStatus: p.verification_status,
  }));
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

const inr = (amount: number) => amount.toLocaleString("en-IN");

const preferencesSchema = z.object({
  city: z.string(),
  locality: z.string(),
  maxBudget: z.number(),
  maxDistanceKm: z.number(),
  propertyType: z.string(),
  roomType: z.string(),
  requiredFacilities: z.array(z.string()),
  foodPreference: z.string(),
  genderPreference: z.string(),
  destinationName: z.string().optional(),
  destinationLat: z.number().optional(),
  destinationLng: z.number().optional(),
});

const aiRecommendations = z.object({
  summary: z.string().optional(),
  recommendations: z
    .array(
      z.object({
        propertyId: z.string(),
        matchPercentage: z.number().optional(),
        reason: z.string().optional(),
        highlights: z.array(z.string()).optional(),
      }),
    )
    .optional(),
});

const RECOMMEND_JSON_SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string" },
    recommendations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          propertyId: { type: "string" },
          matchPercentage: { type: "integer" },
          reason: { type: "string" },
          highlights: { type: "array", items: { type: "string" } },
        },
        required: ["propertyId", "matchPercentage", "reason", "highlights"],
      },
    },
  },
  required: ["summary", "recommendations"],
};

/** Ranks listings against the visitor's preferences; falls back to the weighted score alone. */
export const recommendProperties = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ preferences: preferencesSchema }).parse(data))
  .handler(async ({ data }): Promise<RecommendationResponse> => {
    const { preferences } = data;
    const candidates = scoreProperties(await loadCandidates(), preferences);
    if (candidates.length === 0) {
      return {
        source: "rule-based",
        summary:
          'No available properties matched your strict city, gender, and budget constraints. Try widening your budget or selecting "All Cities".',
        recommendations: [],
      };
    }

    const deterministic = (c: ScoredCandidate) => ({
      propertyId: c.property.id,
      matchPercentage: c.matchPercentage,
      distanceKm: c.distanceKm,
      reason: c.ruleReason,
      highlights: [
        c.budgetDiff >= 0 ? `₹${inr(c.budgetDiff)} under budget` : "Near budget cap",
        `${c.distanceKm} km to ${preferences.destinationName || c.property.nearbyHub}`,
        `${c.matchedFacilities.length}/${preferences.requiredFacilities.length} facilities`,
      ],
      breakdown: c.breakdown,
    });
    const fallback = (reason: string): RecommendationResponse => ({
      source: "rule-based-fallback",
      fallbackReason: reason,
      summary: `Found ${candidates.length} stays ranked across budget, ${preferences.destinationName || "destination"} distance, location, room type, and amenities.`,
      recommendations: candidates.map(deterministic),
    });

    const compact = candidates.map((c) => ({
      propertyId: c.property.id,
      name: c.property.name,
      city: c.property.city,
      locality: c.property.locality,
      nearbyHub: c.property.nearbyHub,
      monthlyRent: c.property.monthlyRent,
      propertyType: c.property.propertyType,
      roomTypes: c.property.roomTypes,
      genderAllowed: c.property.genderAllowed,
      foodIncluded: c.property.foodIncluded,
      distanceKm: c.distanceKm,
      rating: c.property.rating,
      availability: c.property.availability,
      matchedFacilities: c.matchedFacilities,
      missingFacilities: c.missingFacilities,
      computedMatchPercentage: c.matchPercentage,
      breakdown: c.breakdown,
    }));

    const prompt = `You are the senior rental recommendation engine for Smart Rental Finder in India.
Evaluate the user's preferences against the pre-scored candidate properties below across ALL FIVE criteria:
1) Monthly Budget vs Rent
2) Commute Distance in km to "${preferences.destinationName || "selected destination"}"
3) Location fit (city, locality "${preferences.locality || "any"}", nearby hub)
4) Property Type ("${preferences.propertyType}") & Room Sharing ("${preferences.roomType}")
5) Required Facilities & Food preference

CRITICAL RULES:
- Recommend ONLY properties from Candidate Properties using exact propertyId values. Return all top candidates sorted best-first.
- Keep matchPercentage aligned with computedMatchPercentage (adjust +/- 3 points at most if qualitative fit justifies it).
- For EACH recommendation, write a clear, transparent 2-sentence "reason" explaining specifically why it matches (or trades off) on budget, exact km distance, locality/hub, room type, and matched/missing facilities.
- Include 3 concise "highlights" strings per recommendation (e.g., "₹1,300 under budget", "1.4 km from MANIT", "Food + Wi-Fi included").
- Provide a crisp 1-sentence overall "summary".
- Reply with JSON only.

User Preferences:
${JSON.stringify(preferences, null, 2)}

Candidate Properties:
${JSON.stringify(compact, null, 2)}`;

    try {
      const text = await generateJsonText(prompt, "rental_recommendations", RECOMMEND_JSON_SCHEMA);
      const parsed = aiRecommendations.safeParse(parseJson(text));
      const byId = new Map(candidates.map((c) => [c.property.id, c]));
      const enriched = (parsed.success ? (parsed.data.recommendations ?? []) : []).flatMap((r) => {
        const base = byId.get(r.propertyId);
        if (!base) return [];
        const highlights =
          r.highlights && r.highlights.length > 0
            ? r.highlights
            : [
                base.budgetDiff >= 0 ? `₹${inr(base.budgetDiff)} under budget` : "Near budget",
                `${base.distanceKm} km away`,
                `₹${inr(base.property.monthlyRent)}/mo`,
              ];
        return [
          {
            propertyId: r.propertyId,
            matchPercentage: Math.max(
              35,
              Math.min(99, Math.round(r.matchPercentage || base.matchPercentage)),
            ),
            distanceKm: base.distanceKm,
            reason: r.reason || base.ruleReason,
            highlights: highlights.slice(0, 3),
            breakdown: base.breakdown,
          },
        ];
      });
      if (enriched.length === 0) {
        return fallback("AI returned empty results; displaying deterministic weighted ranking.");
      }
      return {
        source: "gemini",
        model: RENTAL_AI_MODEL,
        summary:
          (parsed.success ? parsed.data.summary : undefined) ||
          `Top ${enriched.length} AI-ranked rental stays matching your budget, commute distance, room type, and amenities.`,
        recommendations: enriched,
      };
    } catch (error) {
      console.error("AI recommendation error:", error);
      return fallback("AI service unavailable; using local scoring.");
    }
  });

const chatInput = z.object({
  message: z.string().min(1).max(2000),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(4000) }))
    .max(12)
    .optional(),
  destinationName: z.string().optional(),
  destinationLat: z.number().optional(),
  destinationLng: z.number().optional(),
  language: z.enum(["en", "hi"]).optional(),
});

const aiChatReply = z.object({
  reply: z.string().optional(),
  followUpQuestion: z.string().optional(),
  matchedItems: z
    .array(z.object({ propertyId: z.string(), reason: z.string().optional() }))
    .optional(),
});

const CHAT_JSON_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    followUpQuestion: { type: "string" },
    matchedItems: {
      type: "array",
      items: {
        type: "object",
        properties: { propertyId: { type: "string" }, reason: { type: "string" } },
        required: ["propertyId", "reason"],
      },
    },
  },
  required: ["reply", "matchedItems"],
};

export interface RentMateReply {
  source: string;
  reply: string;
  matchedItems: RentMateMatchedItem[];
  followUpQuestion?: string | undefined;
}

/** RentMate AI: finds listings for a plain-language request, in English or Hindi. */
export const chatWithRentMate = createServerFn({ method: "POST" })
  .inputValidator((data) => chatInput.parse(data))
  .handler(async ({ data }): Promise<RentMateReply> => {
    const history = data.history ?? [];
    const isHindi = data.language === "hi";
    const { matches, refLabel, shouldAskFoodWifiFollowUp, userConfirmedBoth, parsed } =
      parseNaturalQueryAndFilter(
        data.message,
        history,
        await loadCandidates(),
        data.destinationLat,
        data.destinationLng,
        data.destinationName,
      );
    const matchedItems = matches.map((m) => ({ propertyId: m.property.id, reason: m.reason }));
    const budgetLabel = parsed.maxBudget ? `₹${inr(parsed.maxBudget)}` : "";

    const ruleBased = (): Omit<RentMateReply, "source"> => {
      if (matches.length === 0) {
        return {
          reply: isHindi
            ? "क्षमा करें, आपकी शर्तों के अनुसार कोई सटीक प्रॉपर्टी नहीं मिली। कृपया बजट थोड़ा बढ़ाएं या किसी अन्य शहर या कॉलेज का नाम पूछें।"
            : "I could not find an exact available match for those strict criteria. Try raising your monthly budget slightly or asking about Bhopal, Indore, Pune, Bengaluru, or Delhi.",
          matchedItems: [],
          followUpQuestion: isHindi
            ? "क्या मैं आपका बजट ₹2,000 बढ़ाकर दिखाऊँ?"
            : "Would you like me to check stays within +₹2,000 of your budget?",
        };
      }
      if (shouldAskFoodWifiFollowUp) {
        return {
          reply: isHindi
            ? `मुझे ${refLabel} के पास ${matches.length} उपयुक्त प्रॉपर्टी मिली हैं${budgetLabel ? ` (${budgetLabel} के अंदर)` : ""}। क्या आपको खाना (Food) और Wi-Fi दोनों चाहिए?`
            : `I found ${matches.length} matching properties near ${refLabel}${budgetLabel ? ` under ${budgetLabel}` : ""}. Do you need food and Wi-Fi?`,
          matchedItems: [],
          followUpQuestion: isHindi ? "हाँ, दोनों चाहिए" : "Yes, both",
        };
      }
      const intro = userConfirmedBoth
        ? isHindi
          ? `बिल्कुल! यहाँ ${refLabel} के पास खाना और Wi-Fi वाली ${matches.length} प्रॉपर्टी दूरी के क्रम में दी गई हैं:`
          : `Here are the ${matches.length} matching properties near ${refLabel} with food & Wi-Fi, sorted by distance:`
        : isHindi
          ? `आपकी खोज के आधार पर ${refLabel} के पास ${matches.length} उपयुक्त प्रॉपर्टी मिली हैं (दूरी के क्रम में):`
          : `Here are ${matches.length} matching properties near ${refLabel}, sorted by distance & fit:`;
      return { reply: intro, matchedItems };
    };

    // The clarifying question is answered directly, so the conversation stays crisp.
    if (shouldAskFoodWifiFollowUp || matches.length === 0) {
      return { source: "gemini", ...ruleBased() };
    }

    const candidateSummary = matches.map((m) => ({
      id: m.property.id,
      name: m.property.name,
      city: m.property.city,
      locality: m.property.locality,
      monthlyRent: m.property.monthlyRent,
      propertyType: m.property.propertyType,
      genderAllowed: m.property.genderAllowed,
      foodIncluded: m.property.foodIncluded,
      facilities: m.property.facilities,
      distanceKm: m.distanceKm,
      verified: m.property.verificationStatus === "verified",
      nearbyHub: m.property.nearbyHub,
    }));
    const historyText = history
      .slice(-6)
      .map((h) => `${h.role === "user" ? "User" : "RentMate AI"}: ${h.text}`)
      .join("\n");

    const prompt = `You are RentMate AI, a warm, concise rental assistant for Smart Rental Finder in India.
Respond in ${isHindi ? "Hindi (Devanagari script)" : "concise, helpful English"}.

Recent Conversation:
${historyText || "None"}
Latest User Message: "${data.message}"
Resolved Campus / Area Reference: "${refLabel}"

Matching database properties (already sorted by distance and fit):
${JSON.stringify(candidateSummary, null, 2)}

Instructions:
1. Recommend ONLY properties from the list above using exact propertyId values (never invent properties or prices).
2. Write a short conversational "reply" introducing the matches (mentioning sorted by distance if relevant).
3. For each selected property in matchedItems, provide a clear 1-sentence "reason" explaining why it matches the user's requirements (rent, distance in km from ${refLabel}, gender policy, food/Wi-Fi).
4. Keep matchedItems up to 4 items.
5. Reply with JSON only.`;

    try {
      const text = await generateJsonText(prompt, "rentmate_reply", CHAT_JSON_SCHEMA);
      const result = aiChatReply.safeParse(parseJson(text));
      const ai = result.success ? result.data : {};
      const reasons = new Map(matches.map((m) => [m.property.id, m.reason]));
      const safeItems = (ai.matchedItems ?? [])
        .filter((item) => reasons.has(item.propertyId))
        .slice(0, 4)
        .map((item) => ({
          propertyId: item.propertyId,
          reason: item.reason || reasons.get(item.propertyId) || "",
        }));
      return {
        source: "gemini",
        reply: ai.reply || ruleBased().reply,
        matchedItems: safeItems.length > 0 ? safeItems : matchedItems,
        followUpQuestion: ai.followUpQuestion || undefined,
      };
    } catch (error) {
      console.error("AI chat error:", error);
      return { source: "rule-based-fallback", ...ruleBased() };
    }
  });
