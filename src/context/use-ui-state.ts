import { useCallback, useEffect, useState } from "react";

import type { ShowToast, ToastMessage } from "@/context/app-context-types";
import type { LanguageCode, SearchHistoryEntry } from "@/types/rental";

const KEYS = {
  compare: "srf_compare_v1",
  recent: "srf_recent_v1",
  history: "srf_history_v1",
  rmShortlist: "srf_rm_shortlist_v1",
  lang: "srf_lang_v1",
};

function readStored(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

function store(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable (private mode); the choice then lasts for this visit only.
  }
}

function readStringList(key: string): string[] | undefined {
  const value = readStored(key);
  if (!Array.isArray(value)) return undefined;
  return value.filter((entry): entry is string => typeof entry === "string");
}

function isHistoryEntry(value: unknown): value is SearchHistoryEntry {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    "label" in value &&
    "city" in value &&
    "destination" in value &&
    "maxBudget" in value &&
    "timestamp" in value
  );
}

export function useToasts() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback<ShowToast>((text, type = "info") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, showToast, dismissToast };
}

/** Choices kept in this browser: language, comparison list, recent views, searches, shortlist. */
export function useUiState(showToast: ShowToast) {
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [compareIds, setCompareIds] = useState<string[]>(["prop-bpl-01", "prop-bpl-02"]);
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>([]);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryEntry[]>([]);
  const [shortlistedRoommates, setShortlistedRoommates] = useState<string[]>(["rm-01"]);
  // Stored choices are read after the first render so server and browser markup match.
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const lang = readStored(KEYS.lang);
    if (lang === "hi" || lang === "en") setLanguage(lang);
    const compare = readStringList(KEYS.compare);
    if (compare) setCompareIds(compare);
    const recent = readStringList(KEYS.recent);
    if (recent) setRecentlyViewed(recent);
    const shortlist = readStringList(KEYS.rmShortlist);
    if (shortlist) setShortlistedRoommates(shortlist);
    const history = readStored(KEYS.history);
    if (Array.isArray(history)) setSearchHistory(history.filter(isHistoryEntry));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) store(KEYS.lang, language);
  }, [loaded, language]);
  useEffect(() => {
    if (loaded) store(KEYS.compare, compareIds);
  }, [loaded, compareIds]);
  useEffect(() => {
    if (loaded) store(KEYS.recent, recentlyViewed);
  }, [loaded, recentlyViewed]);
  useEffect(() => {
    if (loaded) store(KEYS.history, searchHistory);
  }, [loaded, searchHistory]);
  useEffect(() => {
    if (loaded) store(KEYS.rmShortlist, shortlistedRoommates);
  }, [loaded, shortlistedRoommates]);

  const markViewed = useCallback((propertyId: string) => {
    setRecentlyViewed((prev) =>
      [propertyId, ...prev.filter((id) => id !== propertyId)].slice(0, 8),
    );
  }, []);

  const toggleCompare = (propertyId: string) => {
    if (compareIds.includes(propertyId)) {
      setCompareIds(compareIds.filter((id) => id !== propertyId));
      showToast("Removed from comparison list.", "info");
      return;
    }
    if (compareIds.length >= 3) {
      showToast("You can compare up to 3 properties at once. Remove one first.", "error");
      return;
    }
    setCompareIds([...compareIds, propertyId]);
    showToast("Added to side-by-side comparison.", "success");
  };

  const removeFromCompare = (propertyId: string) => {
    setCompareIds((prev) => prev.filter((id) => id !== propertyId));
  };

  const clearCompare = () => {
    setCompareIds([]);
    showToast("Comparison list cleared.", "info");
  };

  const addSearchHistory = (entry: Omit<SearchHistoryEntry, "id" | "timestamp">) => {
    const next: SearchHistoryEntry = {
      ...entry,
      id: `hist-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    setSearchHistory((prev) => [next, ...prev].slice(0, 10));
  };

  const clearSearchHistory = () => setSearchHistory([]);

  const toggleShortlistRoommate = (profileId: string) => {
    const exists = shortlistedRoommates.includes(profileId);
    setShortlistedRoommates(
      exists
        ? shortlistedRoommates.filter((id) => id !== profileId)
        : [profileId, ...shortlistedRoommates],
    );
    showToast(
      exists ? "Removed roommate from shortlist." : "Roommate added to your shortlist.",
      exists ? "info" : "success",
    );
  };

  return {
    language,
    setLanguage,
    compareIds,
    toggleCompare,
    removeFromCompare,
    clearCompare,
    recentlyViewed,
    markViewed,
    searchHistory,
    addSearchHistory,
    clearSearchHistory,
    shortlistedRoommates,
    toggleShortlistRoommate,
  };
}
