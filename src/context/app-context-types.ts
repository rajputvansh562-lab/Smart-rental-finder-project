import type { Dispatch, SetStateAction } from "react";

import type {
  DestinationHub,
  LanguageCode,
  PageRoute,
  Property,
  PropertyReport,
  PropertyReview,
  RoommateConnectionRequest,
  RoommateProfile,
  SearchFilters,
  SearchHistoryEntry,
  UserProfile,
  UserRole,
  VerificationStatus,
  VisitRequest,
} from "@/types/rental";

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info";
  text: string;
}

export type ShowToast = (text: string, type?: ToastMessage["type"]) => void;

export type NewPropertyInput = Omit<
  Property,
  | "id"
  | "createdAt"
  | "rating"
  | "reviewCount"
  | "reviews"
  | "ownerVerified"
  | "verificationStatus"
  | "duplicateSuspected"
>;

export type RoommateProfileInput = Omit<RoommateProfile, "id" | "isDemo">;

export interface PropertySearchInput {
  filters: SearchFilters;
  destination: DestinationHub;
}

export interface AppContextValue {
  route: PageRoute;
  selectedPropertyId: string | null;
  navigate: (route: PageRoute, propertyId?: string) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  properties: Property[];
  refreshProperties: () => Promise<void>;
  searchProperties: (input: PropertySearchInput) => Promise<Property[] | null>;
  addProperty: (
    prop: NewPropertyInput,
  ) => Promise<{ property: Property | null; duplicateFound: boolean }>;
  updateProperty: (id: string, patch: Partial<Property>) => Promise<void>;
  deleteProperty: (id: string) => Promise<void>;
  uploadPropertyImage: (file: File) => Promise<string>;
  verifyProperty: (id: string, status: VerificationStatus, notes?: string) => Promise<void>;
  addPropertyReview: (
    propertyId: string,
    review: Omit<PropertyReview, "id" | "date" | "status">,
  ) => Promise<void>;
  moderateReview: (
    propertyId: string,
    reviewId: string,
    decision: "approved" | "rejected",
  ) => Promise<void>;
  filters: SearchFilters;
  setFilters: Dispatch<SetStateAction<SearchFilters>>;
  resetFilters: () => void;
  selectedDestination: DestinationHub;
  setSelectedDestination: (hub: DestinationHub) => void;
  destinationQuery: string;
  setDestinationQuery: (q: string) => void;
  favorites: string[];
  toggleFavorite: (propertyId: string) => Promise<void>;
  compareIds: string[];
  toggleCompare: (propertyId: string) => void;
  removeFromCompare: (propertyId: string) => void;
  clearCompare: () => void;
  recentlyViewed: string[];
  markViewed: (propertyId: string) => void;
  searchHistory: SearchHistoryEntry[];
  addSearchHistory: (entry: Omit<SearchHistoryEntry, "id" | "timestamp">) => void;
  clearSearchHistory: () => void;
  visitRequests: VisitRequest[];
  scheduleVisit: (req: Omit<VisitRequest, "id" | "status" | "createdAt">) => Promise<void>;
  updateVisitStatus: (visitId: string, status: "approved" | "rejected") => Promise<void>;
  reports: PropertyReport[];
  submitPropertyReport: (
    report: Omit<PropertyReport, "id" | "status" | "createdAt">,
  ) => Promise<void>;
  resolveReport: (reportId: string) => Promise<void>;
  roommateProfiles: RoommateProfile[];
  addRoommateProfile: (profile: RoommateProfileInput) => Promise<void>;
  myRoommateProfile: RoommateProfile | null;
  saveMyRoommateProfile: (profile: RoommateProfileInput) => Promise<void>;
  shortlistedRoommates: string[];
  toggleShortlistRoommate: (profileId: string) => void;
  roommateConnections: RoommateConnectionRequest[];
  sendRoommateRequest: (
    targetProfileId: string,
    targetName: string,
    message: string,
  ) => Promise<void>;
  respondRoommateRequest: (requestId: string, decision: "accepted" | "rejected") => Promise<void>;
  aiAssistantOpen: boolean;
  setAiAssistantOpen: (open: boolean) => void;
  registeredUsers: UserProfile[];
  user: UserProfile | null;
  /** False until the first check for an existing session has finished. */
  authReady: boolean;
  adminConfigured: boolean;
  loginWithEmail: (email: string, password: string) => Promise<boolean>;
  loginWithGoogle: (requestedRole?: "student" | "owner") => Promise<UserProfile | null>;
  /** Signs in to the shared test tenant or owner account. */
  loginAsTestAccount: (kind: "tenant" | "owner") => Promise<boolean>;
  loginAdminWithPasscode: (passcode: string) => Promise<boolean>;
  registerUser: (
    profile: Omit<UserProfile, "id"> & { password: string; role: UserRole },
  ) => Promise<boolean>;
  requestPasswordReset: (email: string) => Promise<boolean>;
  /** Switches a signed-in tenant account to a property owner account. */
  becomeOwner: () => Promise<boolean>;
  updateUserProfile: (patch: Partial<UserProfile>) => Promise<void>;
  logout: () => Promise<void>;
  toasts: ToastMessage[];
  showToast: ShowToast;
  dismissToast: (id: string) => void;
}
