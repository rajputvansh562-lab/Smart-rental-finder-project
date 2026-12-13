import type { RoomType, RoommateProfile } from '@/types/rental';

export interface CompatibilityPrefs {
  city: string;
  preferredLocality: string;
  maxBudget: number;
  roomSharingPreference: RoomType;
  dietPreference: 'Vegetarian' | 'Non-Vegetarian' | 'Flexible';
  sleepSchedule: 'Early Bird' | 'Night Owl' | 'Flexible';
  cleanliness: 'Very Neat' | 'Organized' | 'Relaxed';
  hobbies: string[];
}

export interface CompatibilityResult {
  percentage: number;
  reasons: string[];
}

export function computeRoommateCompatibility(
  candidate: RoommateProfile,
  prefs: CompatibilityPrefs
): CompatibilityResult {
  let score = 0;
  const reasons: string[] = [];

  // 1. City & Locality (25 pts)
  if (prefs.city === 'All' || candidate.city.toLowerCase() === prefs.city.toLowerCase()) {
    score += 18;
    if (
      prefs.preferredLocality.trim() &&
      candidate.preferredLocality
        .toLowerCase()
        .includes(prefs.preferredLocality.trim().toLowerCase())
    ) {
      score += 7;
      reasons.push(`Same preferred locality (${candidate.preferredLocality})`);
    } else if (prefs.city !== 'All') {
      reasons.push(`Same city (${candidate.city})`);
    }
  } else {
    score += 4;
  }

  // 2. Budget Fit (25 pts)
  const budgetDiff = Math.abs(candidate.maxBudget - prefs.maxBudget);
  if (budgetDiff <= 1000) {
    score += 25;
    reasons.push('Aligned monthly budget');
  } else if (budgetDiff <= 2500) {
    score += 18;
    reasons.push('Close budget range');
  } else if (budgetDiff <= 4500) {
    score += 10;
  } else {
    score += 4;
  }

  // 3. Room-Sharing Preference (15 pts)
  if (candidate.roomSharingPreference === prefs.roomSharingPreference) {
    score += 15;
    reasons.push(`Matches ${candidate.roomSharingPreference}`);
  } else {
    score += 6;
  }

  // 4. Diet, Study/Sleep & Cleanliness Habits (25 pts)
  if (
    candidate.dietPreference === prefs.dietPreference ||
    candidate.dietPreference === 'Flexible' ||
    prefs.dietPreference === 'Flexible'
  ) {
    score += 8;
  }
  if (
    candidate.sleepSchedule === prefs.sleepSchedule ||
    candidate.sleepSchedule === 'Flexible' ||
    prefs.sleepSchedule === 'Flexible'
  ) {
    score += 9;
    reasons.push(`${candidate.sleepSchedule} routine match`);
  }
  if (candidate.cleanliness === prefs.cleanliness) {
    score += 8;
    reasons.push(`${candidate.cleanliness} cleanliness standard`);
  } else if (
    (candidate.cleanliness === 'Very Neat' && prefs.cleanliness === 'Organized') ||
    (candidate.cleanliness === 'Organized' && prefs.cleanliness === 'Very Neat')
  ) {
    score += 5;
  } else {
    score += 2;
  }

  // 5. Shared Hobbies & Interests (10 pts)
  const candHobbies = (candidate.hobbies || []).map((h) => h.toLowerCase());
  const sharedHobbies = prefs.hobbies.filter((h) =>
    candHobbies.some((ch) => ch.includes(h.toLowerCase()) || h.toLowerCase().includes(ch))
  );
  if (sharedHobbies.length > 0) {
    score += Math.min(10, 5 + sharedHobbies.length * 3);
    reasons.push(`Shared interest: ${sharedHobbies[0]}`);
  } else {
    score += 3;
  }

  const percentage = Math.min(99, Math.max(42, Math.round(score)));
  return { percentage, reasons };
}

export function getInitials(name: string) {
  return name
    .replace('(Demo)', '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}
