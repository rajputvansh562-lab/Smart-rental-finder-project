import { createFileRoute } from '@tanstack/react-router';
import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Flag,
  GitCompareArrows,
  Heart,
  MapPin,
  Navigation,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Star,
  TrendingDown,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import { ExpenseCalculator } from '@/components/rental/ExpenseCalculator';
import { PropertyImage } from '@/components/rental/PropertyImage';
import { RentalMap } from '@/components/rental/RentalMap';
import { PropertyContactCard } from '@/components/property/PropertyContactCard';
import { PropertyReviews } from '@/components/property/PropertyReviews';
import { useApp } from '@/context/AppContext';
import {
  calculateDistanceKm,
  computeLocalityPriceInsight,
  formatINR,
} from '@/utils/distance';

const REPORT_REASONS = [
  'Suspected Scam / Advance Booking Fee Demand',
  'Misleading Photos or Pricing',
  'Duplicate Listing',
  'Safety or Security Concern',
  'Listing Unavailable / Wrong Address',
];

function PropertyDetailsPage() {
  const {
    properties,
    selectedPropertyId,
    markViewed,
    navigate,
    selectedDestination,
    favorites,
    toggleFavorite,
    compareIds,
    toggleCompare,
    submitPropertyReport,
    user,
    showToast,
  } = useApp();

  const property = properties.find((p) => p.id === selectedPropertyId);
  const propertyId = property?.id;
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  // Report Listing State
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Suspected Scam / Advance Booking Fee Demand');
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => {
    setActivePhotoIdx(0);
  }, [propertyId]);

  useEffect(() => {
    if (propertyId) markViewed(propertyId);
  }, [propertyId, markViewed]);

  if (!property) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-[#0F1E36]">Property not found</h2>
        <button
          type="button"
          onClick={() => navigate('explore')}
          className="mt-4 px-5 py-2.5 bg-[#0F1E36] text-white text-sm font-semibold rounded-lg cursor-pointer"
        >
          Browse Properties
        </button>
      </div>
    );
  }

  const distanceKm = calculateDistanceKm(
    selectedDestination.lat,
    selectedDestination.lng,
    property.lat,
    property.lng
  );
  const isFav = favorites.includes(property.id);
  const isCompared = compareIds.includes(property.id);
  const isOfficiallyVerified =
    property.verificationStatus === 'verified' && property.ownerVerified;
  const priceInsight = computeLocalityPriceInsight(property, properties);

  const handleShare = async () => {
    const shareText = `${property.name} (${property.locality}, ${property.city}) — ${formatINR(property.monthlyRent)}/month on Smart Rental Finder`;
    try {
      await navigator.clipboard.writeText(`${shareText}\n${window.location.href}`);
      showToast('Property details copied to clipboard!', 'success');
    } catch {
      showToast(shareText, 'info');
    }
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (reportDetails.trim().length < 10) {
      showToast('Please describe the issue (at least 10 characters).', 'error');
      return;
    }
    void submitPropertyReport({
      propertyId: property.id,
      propertyName: property.name,
      reason: reportReason,
      details: reportDetails.trim(),
      reportedBy: user?.name || 'Anonymous Visitor',
    });
    setReportDetails('');
    setReportOpen(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          type="button"
          onClick={() => navigate('explore')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F1E36] hover:text-sky-700 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Explore Listings</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setReportOpen((prev) => !prev)}
            className="px-3.5 py-2 text-xs font-semibold border border-rose-200 bg-rose-50/70 rounded-lg text-rose-700 hover:bg-rose-100 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Report Listing</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="px-3.5 py-2 text-xs font-semibold border border-slate-200 bg-white rounded-lg text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </button>
          <button
            type="button"
            onClick={() => toggleFavorite(property.id)}
            className={`px-3.5 py-2 text-xs font-semibold border rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
              isFav
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-600 text-rose-600' : ''}`} />
            <span>{isFav ? 'Saved' : 'Save Property'}</span>
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(property.id)}
            className={`px-3.5 py-2 text-xs font-semibold border rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
              isCompared
                ? 'bg-sky-50 border-sky-300 text-sky-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <GitCompareArrows className="w-3.5 h-3.5" />
            <span>{isCompared ? 'In Compare' : 'Add to Compare'}</span>
          </button>
        </div>
      </div>

      {/* Report Listing Inline Panel */}
      {reportOpen && (
        <form
          onSubmit={handleSubmitReport}
          className="mb-6 bg-rose-50 border border-rose-200 rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-rose-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-700" />
              <span>Report Suspicious or Inaccurate Listing</span>
            </h2>
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="h-10 px-3 text-xs border border-rose-200 rounded-lg bg-white text-slate-800"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Explain the issue (e.g. duplicate post, advance fee demand)..."
              className="sm:col-span-2 h-10 px-3 text-xs border border-rose-200 rounded-lg bg-white"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold bg-rose-700 hover:bg-rose-800 text-white rounded-lg cursor-pointer"
          >
            Submit Report to Safety Team
          </button>
        </form>
      )}

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Details Column */}
        <div className="lg:col-span-8 space-y-8">
          {/* Gallery */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden p-3">
            <div className="aspect-[16/10] rounded-xl overflow-hidden bg-slate-100">
              <PropertyImage
                src={property.images[activePhotoIdx] || property.images[0]}
                alt={`${property.name} photo ${activePhotoIdx + 1}`}
                className="w-full h-full object-cover"
              />
            </div>
            {property.images.length > 1 && (
              <div className="mt-3 grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {property.images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                      activePhotoIdx === idx
                        ? 'border-[#0F1E36] opacity-100'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <PropertyImage
                      src={img}
                      alt={`${property.name} thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Core Property Summary */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                {property.propertyType} · {property.genderAllowed} · {property.availableBeds} beds
                open
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-slate-800 tabular-nums">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                {property.rating.toFixed(1)} ({property.reviewCount} reviews)
              </span>
            </div>

            <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#0F1E36] tracking-tight">
              {property.name}
            </h1>

            {/* Verification & Duplicate Status Banner */}
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
              {isOfficiallyVerified ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 font-semibold text-emerald-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  <span>Verified Property & Verified Owner</span>
                </span>
              ) : property.verificationStatus === 'rejected' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 font-semibold text-rose-800">
                  <AlertTriangle className="w-4 h-4 text-rose-700" />
                  <span>Unverified / Verification Declined</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 font-semibold text-amber-800">
                  <Clock className="w-4 h-4 text-amber-700" />
                  <span>Pending Admin Verification — Inspect carefully before paying</span>
                </span>
              )}

              {property.duplicateSuspected && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 font-semibold text-rose-700">
                  <ShieldAlert className="w-4 h-4" />
                  <span>Potential Duplicate Flagged</span>
                </span>
              )}
            </div>

            <p className="mt-3 text-sm text-slate-600 flex items-start gap-2">
              <MapPin className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
              <span>{property.address}</span>
            </p>

            <p className="mt-2 text-sm text-[#0F1E36] font-medium flex items-center gap-2 tabular-nums">
              <Navigation className="w-4 h-4 text-sky-700 shrink-0" />
              <span>
                ~{distanceKm} km from {selectedDestination.name} (sample estimate)
              </span>
            </p>

            <p className="mt-5 text-sm sm:text-base text-slate-700 leading-relaxed">
              {property.description}
            </p>

            <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-slate-500">Room Options</p>
                <p className="mt-1 text-sm font-semibold text-[#0F1E36]">
                  {property.roomTypes.join(', ')}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Security Deposit</p>
                <p className="mt-1 text-sm font-semibold text-[#0F1E36] tabular-nums">
                  {formatINR(property.securityDeposit)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <p
                  className={`mt-1 text-sm font-semibold ${
                    property.availability === 'Available'
                      ? 'text-emerald-700'
                      : property.availability === 'Limited Rooms'
                        ? 'text-amber-700'
                        : 'text-rose-700'
                  }`}
                >
                  {property.availability}
                </p>
              </div>
            </div>
          </div>

          {/* Smart Price Insights Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#0F1E36] flex items-center gap-2">
                {priceInsight.status === 'below' ? (
                  <TrendingDown className="w-5 h-5 text-emerald-700" />
                ) : (
                  <TrendingUp className="w-5 h-5 text-sky-700" />
                )}
                <span>Smart Price Insights</span>
              </h2>
              <span className="text-[11px] font-medium text-slate-500">
                Demo Statistics · {priceInsight.sampleSize} sample listings
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 border border-slate-200/80 rounded-xl p-4">
              <div>
                <p className="text-xs text-slate-500">This Listing</p>
                <p className="mt-0.5 text-xl font-bold text-[#0F1E36] tabular-nums">
                  {formatINR(property.monthlyRent)}/mo
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{priceInsight.scopeLabel} Avg</p>
                <p className="mt-0.5 text-xl font-bold text-slate-800 tabular-nums">
                  {formatINR(priceInsight.avgRent)}/mo
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Price Position</p>
                <p
                  className={`mt-0.5 text-sm font-bold tabular-nums ${
                    priceInsight.status === 'below'
                      ? 'text-emerald-700'
                      : priceInsight.status === 'above'
                        ? 'text-amber-700'
                        : 'text-sky-700'
                  }`}
                >
                  {priceInsight.status === 'below'
                    ? `${Math.abs(priceInsight.diffPercent)}% Below Sample Avg (${formatINR(Math.abs(priceInsight.diffAmount))} less)`
                    : priceInsight.status === 'above'
                      ? `${priceInsight.diffPercent}% Above Sample Avg (+${formatINR(priceInsight.diffAmount)})`
                      : `Near Local Sample Average`}
                </p>
              </div>
            </div>
          </div>

          {/* Amenities & Facilities */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-[#0F1E36]">Amenities & Facilities</h2>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {property.facilities.map((fac) => (
                <div
                  key={fac}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm text-slate-800"
                >
                  <CheckCircle2 className="w-4 h-4 text-sky-700 shrink-0" />
                  <span>{fac}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Monthly Expense Calculator */}
          <ExpenseCalculator
            initialRent={property.monthlyRent}
            foodIncluded={property.foodIncluded}
            compact
          />

          {/* Food, Security, House Rules */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <h3 className="text-base font-bold text-[#0F1E36] flex items-center gap-2">
                  <Utensils className="w-4 h-4 text-sky-700" />
                  <span>Food & Dining</span>
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {property.foodDetails}
                </p>
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0F1E36] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-sky-700" />
                  <span>Safety & Security</span>
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {property.securityDetails}
                </p>
              </div>
            </div>

            <div className="pt-5 border-t border-slate-100">
              <h3 className="text-base font-bold text-[#0F1E36]">House Rules</h3>
              <ul className="mt-2.5 space-y-1.5 text-sm text-slate-600 list-disc pl-5">
                {property.houseRules.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ul>
            </div>

            {/* Anti-Scam Safety Advisory */}
            <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Tenant Safety & Anti-Scam Advisory</span>
              </p>
              <p className="leading-relaxed">
                Never transfer booking tokens, ID proofs, or security deposits online before visiting
                the property in person and verifying the caretaker or owner’s identity. Use the
                Report Listing button if anyone asks for advance UPI payments before a visit.
              </p>
            </div>
          </div>

          {/* Location Map */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-[#0F1E36] mb-1">Location & Commute Map</h2>
            <p className="text-xs text-slate-500 mb-4">
              Showing {property.name} relative to {selectedDestination.name}.
            </p>
            <RentalMap
              properties={[property]}
              destination={selectedDestination}
              onSelectProperty={() => {}}
              heightClass="h-[300px]"
            />
          </div>

          <PropertyReviews property={property} />
        </div>

        <PropertyContactCard property={property} />
      </div>
    </div>
  );
}

export const Route = createFileRoute('/property/$propertyId')({
  head: () => ({
    meta: [
      { title: 'Property Details — Smart Rental Finder' },
      { name: 'description', content: 'Rent, facilities, reviews, owner contact and visit scheduling for this stay.' },
      { property: 'og:title', content: 'Property Details — Smart Rental Finder' },
      { property: 'og:description', content: 'Rent, facilities, reviews, owner contact and visit scheduling for this stay.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: PropertyDetailsPage,
});
