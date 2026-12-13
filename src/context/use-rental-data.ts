import { useServerFn } from "@tanstack/react-start";
import { useCallback, useState } from "react";

import type { AppContextValue, ShowToast } from "@/context/app-context-types";
import {
  getMyData,
  listRoommates,
  respondRoommateRequest as respondRoommateRequestFn,
  saveRoommateProfile,
  scheduleVisit as scheduleVisitFn,
  sendRoommateRequest as sendRoommateRequestFn,
  toggleFavorite as toggleFavoriteFn,
  updateVisitStatus as updateVisitStatusFn,
} from "@/lib/engagement.functions";
import {
  moderateReview as moderateReviewFn,
  resolveReport as resolveReportFn,
  verifyProperty as verifyPropertyFn,
} from "@/lib/moderation.functions";
import {
  addPropertyReview as addPropertyReviewFn,
  createProperty,
  deleteProperty as deletePropertyFn,
  listProperties,
  reportProperty,
  updateProperty as updatePropertyFn,
  uploadPropertyImage as uploadPropertyImageFn,
} from "@/lib/properties.functions";
import type {
  PageRoute,
  Property,
  PropertyReport,
  RoommateConnectionRequest,
  RoommateProfile,
  UserProfile,
  VisitRequest,
} from "@/types/rental";

export interface Catalogue {
  properties: Property[];
  roommates: RoommateProfile[];
}

type RentalDataApi = Pick<
  AppContextValue,
  | "properties"
  | "refreshProperties"
  | "searchProperties"
  | "addProperty"
  | "updateProperty"
  | "deleteProperty"
  | "uploadPropertyImage"
  | "verifyProperty"
  | "addPropertyReview"
  | "moderateReview"
  | "favorites"
  | "toggleFavorite"
  | "visitRequests"
  | "scheduleVisit"
  | "updateVisitStatus"
  | "reports"
  | "submitPropertyReport"
  | "resolveReport"
  | "roommateProfiles"
  | "addRoommateProfile"
  | "myRoommateProfile"
  | "saveMyRoommateProfile"
  | "roommateConnections"
  | "sendRoommateRequest"
  | "respondRoommateRequest"
  | "registeredUsers"
> & {
  /** Reloads everything the given member (or a signed-out visitor) may see. */
  reloadFor: (user: UserProfile | null) => Promise<void>;
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Failed to read image"));
    });
    reader.addEventListener("error", () => reject(new Error("Failed to read image")));
    reader.readAsDataURL(file);
  });
}

/** Listings, favourites, visits, reports and roommate data, with the actions that change them. */
export function useRentalData(
  initial: Catalogue,
  showToast: ShowToast,
  getUser: () => Promise<UserProfile | null>,
  navigate: (route: PageRoute) => void,
): RentalDataApi {
  const [properties, setProperties] = useState<Property[]>(initial.properties);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [visitRequests, setVisitRequests] = useState<VisitRequest[]>([]);
  const [reports, setReports] = useState<PropertyReport[]>([]);
  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>([]);
  const [roommateProfiles, setRoommateProfiles] = useState<RoommateProfile[]>(initial.roommates);
  const [myRoommateProfile, setMyRoommateProfile] = useState<RoommateProfile | null>(null);
  const [roommateConnections, setRoommateConnections] = useState<RoommateConnectionRequest[]>([]);

  const listPropertiesFn = useServerFn(listProperties);
  const listRoommatesFn = useServerFn(listRoommates);
  const getMyDataFn = useServerFn(getMyData);
  const createPropertyFn = useServerFn(createProperty);
  const updatePropertyServer = useServerFn(updatePropertyFn);
  const deletePropertyServer = useServerFn(deletePropertyFn);
  const uploadImageServer = useServerFn(uploadPropertyImageFn);
  const verifyPropertyServer = useServerFn(verifyPropertyFn);
  const addReviewServer = useServerFn(addPropertyReviewFn);
  const moderateReviewServer = useServerFn(moderateReviewFn);
  const toggleFavoriteServer = useServerFn(toggleFavoriteFn);
  const scheduleVisitServer = useServerFn(scheduleVisitFn);
  const updateVisitServer = useServerFn(updateVisitStatusFn);
  const reportPropertyServer = useServerFn(reportProperty);
  const resolveReportServer = useServerFn(resolveReportFn);
  const saveRoommateServer = useServerFn(saveRoommateProfile);
  const sendRequestServer = useServerFn(sendRoommateRequestFn);
  const respondRequestServer = useServerFn(respondRoommateRequestFn);

  const requireUser = async (message: string): Promise<UserProfile | null> => {
    const user = await getUser();
    if (!user) {
      showToast(message, "info");
      navigate("auth");
    }
    return user;
  };

  const refreshProperties = useCallback(async () => {
    try {
      const result = await listPropertiesFn({ data: {} });
      setProperties(result.properties);
    } catch {
      // Keep the current list on a transient network error.
    }
  }, [listPropertiesFn]);

  const refreshRoommates = useCallback(async () => {
    try {
      const result = await listRoommatesFn();
      setRoommateProfiles(result.roommates);
      setMyRoommateProfile(result.myRoommateProfile);
      setRoommateConnections(result.connections);
    } catch {
      // Keep the current list on a transient network error.
    }
  }, [listRoommatesFn]);

  const reloadFor = useCallback(
    async (user: UserProfile | null) => {
      await Promise.all([refreshProperties(), refreshRoommates()]);
      if (!user) {
        setFavorites([]);
        setVisitRequests([]);
        setReports([]);
        setRegisteredUsers([]);
        return;
      }
      try {
        const mine = await getMyDataFn();
        setFavorites(mine.favorites);
        setVisitRequests(mine.visits);
        if (mine.admin) {
          setRegisteredUsers(mine.admin.registeredUsers);
          setReports(mine.admin.reports);
          setProperties(mine.admin.properties);
        }
      } catch {
        // Keep what is on screen.
      }
    },
    [refreshProperties, refreshRoommates, getMyDataFn],
  );

  const searchProperties = useCallback<RentalDataApi["searchProperties"]>(
    async ({ filters, destination }) => {
      try {
        const result = await listPropertiesFn({
          data: {
            city: filters.city,
            locality: filters.locality,
            q: filters.query,
            minBudget: Math.min(filters.minBudget, filters.maxBudget),
            maxBudget: Math.max(filters.minBudget, filters.maxBudget),
            propertyTypes: filters.propertyTypes,
            roomTypes: filters.roomTypes,
            gender: filters.genderFilter,
            facilities: filters.facilities,
            verifiedOnly: filters.verifiedOnly,
            maxDistanceKm: filters.maxDistanceKm,
            destLat: destination.lat,
            destLng: destination.lng,
            sortBy: filters.sortBy,
          },
        });
        return result.properties;
      } catch {
        return null;
      }
    },
    [listPropertiesFn],
  );

  const uploadPropertyImage: RentalDataApi["uploadPropertyImage"] = async (file) => {
    const dataBase64 = await readFileAsDataUrl(file);
    const result = await uploadImageServer({
      data: { filename: file.name, mimeType: file.type || "image/jpeg", dataBase64 },
    });
    if (!result.ok) throw new Error(result.error);
    return result.url;
  };

  const addProperty: RentalDataApi["addProperty"] = async (prop) => {
    try {
      const { verificationNotes: _notes, featured: _featured, ownerId: _ownerId, ...input } = prop;
      const result = await createPropertyFn({ data: input });
      if (!result.ok) {
        showToast(result.error, "error");
        return { property: null, duplicateFound: false };
      }
      setProperties((prev) => [result.property, ...prev]);
      showToast(
        result.duplicateFound
          ? `"${result.property.name}" saved as Pending Verification (duplicate alert flagged for Admin review).`
          : `"${result.property.name}" saved as Pending Verification!`,
        result.duplicateFound ? "info" : "success",
      );
      return { property: result.property, duplicateFound: result.duplicateFound };
    } catch {
      showToast("Network error publishing property.", "error");
      return { property: null, duplicateFound: false };
    }
  };

  const updateProperty: RentalDataApi["updateProperty"] = async (id, patch) => {
    try {
      const result = await updatePropertyServer({
        data: {
          id,
          patch: {
            ...(patch.name !== undefined ? { name: patch.name } : {}),
            ...(patch.city !== undefined ? { city: patch.city } : {}),
            ...(patch.locality !== undefined ? { locality: patch.locality } : {}),
            ...(patch.address !== undefined ? { address: patch.address } : {}),
            ...(patch.lat !== undefined ? { lat: patch.lat } : {}),
            ...(patch.lng !== undefined ? { lng: patch.lng } : {}),
            ...(patch.monthlyRent !== undefined ? { monthlyRent: patch.monthlyRent } : {}),
            ...(patch.securityDeposit !== undefined
              ? { securityDeposit: patch.securityDeposit }
              : {}),
            ...(patch.propertyType !== undefined ? { propertyType: patch.propertyType } : {}),
            ...(patch.genderAllowed !== undefined ? { genderAllowed: patch.genderAllowed } : {}),
            ...(patch.roomTypes !== undefined ? { roomTypes: patch.roomTypes } : {}),
            ...(patch.facilities !== undefined ? { facilities: patch.facilities } : {}),
            ...(patch.foodIncluded !== undefined ? { foodIncluded: patch.foodIncluded } : {}),
            ...(patch.foodDetails !== undefined ? { foodDetails: patch.foodDetails } : {}),
            ...(patch.availability !== undefined ? { availability: patch.availability } : {}),
            ...(patch.availableBeds !== undefined ? { availableBeds: patch.availableBeds } : {}),
            ...(patch.nearbyHub !== undefined ? { nearbyHub: patch.nearbyHub } : {}),
            ...(patch.description !== undefined ? { description: patch.description } : {}),
            ...(patch.ownerName !== undefined ? { ownerName: patch.ownerName } : {}),
            ...(patch.ownerPhone !== undefined ? { ownerPhone: patch.ownerPhone } : {}),
            ...(patch.ownerEmail !== undefined ? { ownerEmail: patch.ownerEmail } : {}),
            ...(patch.images !== undefined ? { images: patch.images } : {}),
          },
        },
      });
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      setProperties((prev) => prev.map((p) => (p.id === id ? result.property : p)));
      showToast("Property listing updated.", "success");
    } catch {
      showToast("Network error updating property.", "error");
    }
  };

  const deleteProperty: RentalDataApi["deleteProperty"] = async (id) => {
    try {
      const result = await deletePropertyServer({ data: { id } });
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      setProperties((prev) => prev.filter((p) => p.id !== id));
      setFavorites((prev) => prev.filter((fid) => fid !== id));
      showToast("Property listing removed.", "info");
    } catch {
      showToast("Network error deleting property.", "error");
    }
  };

  const verifyProperty: RentalDataApi["verifyProperty"] = async (id, status, notes) => {
    try {
      const result = await verifyPropertyServer({
        data: { id, status, ...(notes !== undefined ? { notes } : {}) },
      });
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      setProperties((prev) => prev.map((p) => (p.id === id ? result.property : p)));
      showToast(
        status === "verified"
          ? "Property & Owner marked as Verified."
          : "Property verification status updated.",
        status === "verified" ? "success" : "info",
      );
    } catch {
      showToast("Network error updating verification status.", "error");
    }
  };

  const addPropertyReview: RentalDataApi["addPropertyReview"] = async (propertyId, review) => {
    if (!(await requireUser("Please sign in to submit a verified student review."))) return;
    try {
      const result = await addReviewServer({
        data: {
          propertyId,
          rating: review.rating,
          comment: review.comment,
          role: review.role,
          ...(review.categories ? { categories: review.categories } : {}),
        },
      });
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      setProperties((prev) =>
        prev.map((p) =>
          p.id === propertyId ? { ...p, reviews: [result.review, ...p.reviews] } : p,
        ),
      );
      showToast("Review submitted and queued for Admin moderation.", "success");
    } catch {
      showToast("Network error submitting review.", "error");
    }
  };

  const moderateReview: RentalDataApi["moderateReview"] = async (
    _propertyId,
    reviewId,
    decision,
  ) => {
    try {
      const result = await moderateReviewServer({ data: { reviewId, decision } });
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      await refreshProperties();
      showToast(
        decision === "approved" ? "Review approved and published." : "Review rejected.",
        decision === "approved" ? "success" : "info",
      );
    } catch {
      showToast("Network error moderating review.", "error");
    }
  };

  const toggleFavorite: RentalDataApi["toggleFavorite"] = async (propertyId) => {
    if (!(await requireUser("Please sign in to save favorite properties to your account."))) return;
    try {
      const result = await toggleFavoriteServer({ data: { propertyId } });
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      setFavorites(result.favorites);
      showToast(
        result.favorited ? "Saved to your favorites!" : "Removed from saved favorites.",
        result.favorited ? "success" : "info",
      );
    } catch {
      showToast("Network error saving favorite.", "error");
    }
  };

  const scheduleVisit: RentalDataApi["scheduleVisit"] = async (req) => {
    try {
      const result = await scheduleVisitServer({
        data: {
          propertyId: req.propertyId,
          tenantName: req.tenantName,
          tenantEmail: req.tenantEmail,
          visitDate: req.visitDate,
          timeSlot: req.timeSlot,
          notes: req.notes,
        },
      });
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      setVisitRequests((prev) => [result.visit, ...prev]);
      showToast(`Visit requested for ${req.visitDate} (${req.timeSlot}).`, "success");
    } catch {
      showToast("Network error scheduling property visit.", "error");
    }
  };

  const updateVisitStatus: RentalDataApi["updateVisitStatus"] = async (visitId, status) => {
    try {
      const result = await updateVisitServer({ data: { visitId, status } });
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      setVisitRequests((prev) => prev.map((v) => (v.id === visitId ? result.visit : v)));
      showToast(
        status === "approved" ? "Property visit approved!" : "Property visit declined.",
        status === "approved" ? "success" : "info",
      );
    } catch {
      showToast("Network error updating visit status.", "error");
    }
  };

  const submitPropertyReport: RentalDataApi["submitPropertyReport"] = async (report) => {
    try {
      const result = await reportPropertyServer({
        data: {
          propertyId: report.propertyId,
          reason: report.reason,
          details: report.details,
          reportedBy: report.reportedBy,
        },
      });
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      setReports((prev) => [result.report, ...prev]);
      showToast("Suspicious listing report submitted to Admin safety team.", "success");
    } catch {
      showToast("Network error submitting report.", "error");
    }
  };

  const resolveReport: RentalDataApi["resolveReport"] = async (reportId) => {
    try {
      const result = await resolveReportServer({ data: { reportId } });
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      setReports((prev) => prev.map((r) => (r.id === reportId ? result.report : r)));
      showToast("Report marked as resolved.", "success");
    } catch {
      showToast("Network error resolving report.", "error");
    }
  };

  const saveMyRoommateProfile: RentalDataApi["saveMyRoommateProfile"] = async (profile) => {
    if (!(await requireUser("Please sign in to publish your roommate profile."))) return;
    try {
      const { avatarBg, ...rest } = profile;
      const result = await saveRoommateServer({
        data: { ...rest, ...(avatarBg !== undefined ? { avatarBg } : {}) },
      });
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      const saved = result.roommate;
      setMyRoommateProfile(saved);
      setRoommateProfiles((prev) =>
        prev.some((p) => p.id === saved.id)
          ? prev.map((p) => (p.id === saved.id ? saved : p))
          : [saved, ...prev],
      );
      showToast("Roommate matching preferences saved! Compatibility scores updated.", "success");
    } catch {
      showToast("Network error saving roommate profile.", "error");
    }
  };

  const sendRoommateRequest: RentalDataApi["sendRoommateRequest"] = async (
    targetProfileId,
    targetName,
    message,
  ) => {
    if (!(await requireUser("Please sign in to send roommate connection requests."))) return;
    try {
      const result = await sendRequestServer({ data: { targetProfileId, message } });
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      setRoommateConnections((prev) => [result.request, ...prev]);
      showToast(
        `Connection request sent to ${targetName}. Personal contact stays private.`,
        "success",
      );
    } catch {
      showToast("Network error sending connection request.", "error");
    }
  };

  const respondRoommateRequest: RentalDataApi["respondRoommateRequest"] = async (
    requestId,
    decision,
  ) => {
    if (!(await requireUser("Please sign in to respond to roommate requests."))) return;
    try {
      const result = await respondRequestServer({ data: { requestId, decision } });
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      setRoommateConnections((prev) =>
        prev.map((req) => (req.id === requestId ? result.request : req)),
      );
      showToast(
        decision === "accepted"
          ? "Connection request accepted! Safe in-app intro unlocked."
          : "Connection request declined.",
        decision === "accepted" ? "success" : "info",
      );
    } catch {
      showToast("Network error updating roommate request.", "error");
    }
  };

  return {
    properties,
    refreshProperties,
    searchProperties,
    addProperty,
    updateProperty,
    deleteProperty,
    uploadPropertyImage,
    verifyProperty,
    addPropertyReview,
    moderateReview,
    favorites,
    toggleFavorite,
    visitRequests,
    scheduleVisit,
    updateVisitStatus,
    reports,
    submitPropertyReport,
    resolveReport,
    roommateProfiles,
    addRoommateProfile: saveMyRoommateProfile,
    myRoommateProfile,
    saveMyRoommateProfile,
    roommateConnections,
    sendRoommateRequest,
    respondRoommateRequest,
    registeredUsers,
    reloadFor,
  };
}
