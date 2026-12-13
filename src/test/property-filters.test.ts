import { describe, expect, it } from "vitest";

import { filterAndSortProperties } from "@/lib/property-filters";

function listing(overrides: Partial<Parameters<typeof filterAndSortProperties>[0][number]>) {
  return {
    name: "Stay",
    city: "Bhopal",
    locality: "MP Nagar",
    address: "Plot 1, MP Nagar",
    nearby_hub: "MANIT Bhopal",
    description: "A quiet stay",
    lat: 23.21,
    lng: 77.4,
    monthly_rent: 8000,
    property_type: "PG",
    gender_allowed: "Co-Living / Any",
    verification_status: "verified",
    owner_verified: true,
    rating: 4.5,
    room_types: ["Double Sharing"],
    facilities: ["Wi-Fi"],
    ...overrides,
  };
}

describe("Explore filters", () => {
  it("keeps only stays inside the monthly budget", () => {
    const rows = [listing({ name: "Cheap", monthly_rent: 5000 }), listing({ name: "Dear", monthly_rent: 15000 })];

    const result = filterAndSortProperties(rows, { minBudget: 4000, maxBudget: 9000 });

    expect(result.map((row) => row.name)).toEqual(["Cheap"]);
  });

  it("verified-only hides stays whose owner is not verified", () => {
    const rows = [listing({ name: "Checked" }), listing({ name: "Unchecked", owner_verified: false })];

    const result = filterAndSortProperties(rows, { verifiedOnly: true });

    expect(result.map((row) => row.name)).toEqual(["Checked"]);
  });

  it("requires every chosen facility", () => {
    const rows = [
      listing({ name: "Both", facilities: ["Wi-Fi", "AC"] }),
      listing({ name: "One", facilities: ["Wi-Fi"] }),
    ];

    const result = filterAndSortProperties(rows, { facilities: ["Wi-Fi", "AC"] });

    expect(result.map((row) => row.name)).toEqual(["Both"]);
  });

  it("sorts nearest first from the chosen destination", () => {
    const rows = [
      listing({ name: "Far", lat: 23.3, lng: 77.5 }),
      listing({ name: "Near", lat: 23.215, lng: 77.409 }),
    ];

    const result = filterAndSortProperties(rows, { destLat: 23.2145, destLng: 77.4085, sortBy: "nearest" });

    expect(result.map((row) => row.name)).toEqual(["Near", "Far"]);
  });
});
