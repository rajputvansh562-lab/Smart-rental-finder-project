import { useNavigate, useRouterState } from "@tanstack/react-router";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { AppContextValue } from "@/context/app-context-types";
import { useRentalData, type Catalogue } from "@/context/use-rental-data";
import { useSession } from "@/context/use-session";
import { useToasts, useUiState } from "@/context/use-ui-state";
import { DESTINATION_HUBS } from "@/data/rentalData";
import type { DestinationHub, PageRoute, SearchFilters, UserProfile } from "@/types/rental";

export type { ToastMessage } from "@/context/app-context-types";

const DEFAULT_FILTERS: SearchFilters = {
  query: "",
  city: "All",
  locality: "",
  minBudget: 2000,
  maxBudget: 20000,
  maxDistanceKm: null,
  propertyTypes: [],
  roomTypes: [],
  genderFilter: "All",
  facilities: [],
  verifiedOnly: false,
  sortBy: "nearest",
};

const FALLBACK_HUB: DestinationHub = {
  id: "hub-manit",
  name: "MANIT Bhopal",
  shortName: "MANIT Bhopal",
  city: "Bhopal",
  category: "College",
  lat: 23.2145,
  lng: 77.4085,
};
const DEFAULT_HUB = DESTINATION_HUBS[0] ?? FALLBACK_HUB;

const PAGE_BY_SEGMENT: Record<string, PageRoute> = {
  "": "home",
  explore: "explore",
  property: "property",
  compare: "compare",
  recommendations: "recommendations",
  roommates: "roommates",
  calculator: "calculator",
  owner: "owner",
  admin: "admin",
  auth: "auth",
  profile: "profile",
  about: "about",
  contact: "contact",
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ initial, children }: { initial: Catalogue; children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const routerNavigate = useNavigate();
  const [segment = "", propertySegment] = pathname.split("/").filter(Boolean);
  const route = PAGE_BY_SEGMENT[segment] ?? "home";
  const selectedPropertyId =
    route === "property" && propertySegment ? decodeURIComponent(propertySegment) : null;

  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [selectedDestination, setSelectedDestination] = useState<DestinationHub>(DEFAULT_HUB);
  const [destinationQuery, setDestinationQuery] = useState<string>(DEFAULT_HUB.shortName);
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);

  const { toasts, showToast, dismissToast } = useToasts();
  const ui = useUiState(showToast);
  const { markViewed, recentlyViewed } = ui;

  const navigate = useCallback(
    (next: PageRoute, propertyId?: string) => {
      const go = (): Promise<void> => {
        switch (next) {
          case "home":
            return routerNavigate({ to: "/" });
          case "explore":
            return routerNavigate({ to: "/explore" });
          case "compare":
            return routerNavigate({ to: "/compare" });
          case "recommendations":
            return routerNavigate({ to: "/recommendations" });
          case "roommates":
            return routerNavigate({ to: "/roommates" });
          case "calculator":
            return routerNavigate({ to: "/calculator" });
          case "owner":
            return routerNavigate({ to: "/owner" });
          case "admin":
            return routerNavigate({ to: "/admin" });
          case "auth":
            return routerNavigate({ to: "/auth" });
          case "profile":
            return routerNavigate({ to: "/profile" });
          case "about":
            return routerNavigate({ to: "/about" });
          case "contact":
            return routerNavigate({ to: "/contact" });
          case "property": {
            const id = propertyId ?? recentlyViewed[0];
            if (!id) return routerNavigate({ to: "/explore" });
            markViewed(id);
            return routerNavigate({ to: "/property/$propertyId", params: { propertyId: id } });
          }
          default:
            return routerNavigate({ to: "/" });
        }
      };
      void go();
    },
    [routerNavigate, markViewed, recentlyViewed],
  );

  // The data hook asks "who is signed in?" at call time; the session hook answers.
  const waitForUserRef = useRef<() => Promise<UserProfile | null>>(() => Promise.resolve(null));
  const data = useRentalData(initial, showToast, () => waitForUserRef.current(), navigate);
  const { reloadFor, ...rental } = data;
  const onUserChange = useCallback(
    (next: UserProfile | null) => reloadFor(next),
    [reloadFor],
  );
  const { waitForUser, ...session } = useSession(showToast, onUserChange);
  useEffect(() => {
    waitForUserRef.current = waitForUser;
  }, [waitForUser]);

  const value: AppContextValue = {
    route,
    selectedPropertyId,
    navigate,
    ...ui,
    ...rental,
    ...session,
    filters,
    setFilters,
    resetFilters: () => setFilters(DEFAULT_FILTERS),
    selectedDestination,
    setSelectedDestination,
    destinationQuery,
    setDestinationQuery,
    aiAssistantOpen,
    setAiAssistantOpen,
    toasts,
    showToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
