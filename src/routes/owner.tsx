import { createFileRoute } from '@tanstack/react-router';
import React, { useEffect, useState } from 'react';
import { AlertTriangle, Plus, X } from 'lucide-react';
import { AuthLoading } from '@/components/rental/AuthLoading';
import { useApp } from '@/context/AppContext';
import {
  CITY_COORDS,
  DESTINATION_HUBS,
  IMG_HERO,
  IMG_PG_STUDIO,
  SUPPORTED_CITIES,
} from '@/data/rentalData';
import { OwnerSignInPrompt } from '@/components/owner/OwnerSignInPrompt';
import { validateListingForm } from '@/components/owner/listing-form';
import { ListingOptionPickers } from '@/components/owner/ListingOptionPickers';
import { OwnerListingsPanel } from '@/components/owner/OwnerListingsPanel';
import type {
  AvailabilityStatus,
  Facility,
  GenderPolicy,
  Property,
  PropertyType,
  RoomType,
} from '@/types/rental';
import { AVAILABILITY_STATUSES, GENDER_POLICIES, PROPERTY_TYPES, oneOf } from '@/types/rental-values';
import { findMatchingDestination } from '@/utils/distance';

function OwnerDashboardPage() {
  const {
    user,
    properties,
    addProperty,
    updateProperty,
    uploadPropertyImage,
    visitRequests,
    navigate,
    showToast,
    authReady,
  } = useApp();

  const [duplicateAlert, setDuplicateAlert] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState<string>('Bhopal');
  const [locality, setLocality] = useState('');
  const [address, setAddress] = useState('');
  const [monthlyRent, setMonthlyRent] = useState<string>('8500');
  const [securityDeposit, setSecurityDeposit] = useState<string>('8500');
  const [propertyType, setPropertyType] = useState<PropertyType>('PG');
  const [genderAllowed, setGenderAllowed] = useState<GenderPolicy>('Co-Living / Any');
  const [roomTypes, setRoomTypes] = useState<RoomType[]>(['Single Sharing', 'Double Sharing']);
  const [facilities, setFacilities] = useState<Facility[]>(['Wi-Fi', 'Security', 'Furnished Room']);
  const [availability, setAvailability] = useState<AvailabilityStatus>('Available');
  const [availableBeds, setAvailableBeds] = useState<string>('4');
  const [nearbyHub, setNearbyHub] = useState('MANIT Bhopal');
  const [foodDetails, setFoodDetails] = useState(
    '3 nutritious daily meals included with RO drinking water.'
  );
  const [description, setDescription] = useState('');
  const [ownerName, setOwnerName] = useState(user?.name || 'Sunita Deshmukh');
  const [ownerPhone, setOwnerPhone] = useState('+91 98260 00888 (Sample)');
  const [ownerEmail, setOwnerEmail] = useState(user?.email || 'owner.listing@example.com');
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([IMG_PG_STUDIO, IMG_HERO]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (user && !editingId) {
      setOwnerName(user.name);
      setOwnerEmail(user.email);
    }
  }, [user, editingId]);

  if (!authReady) return <AuthLoading />;
  if (!user || user.role === 'student') return <OwnerSignInPrompt />;

  const ownerListings = properties.filter(
    (p) => user.role === 'admin' || p.ownerId === user.id
  );
  const ownerPropertyIds = new Set(ownerListings.map((p) => p.id));
  const incomingVisits = visitRequests.filter((v) => ownerPropertyIds.has(v.propertyId));

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingPhoto(true);
    try {
      for (const file of Array.from(files).slice(0, 3)) {
        if (file.size > 1.5 * 1024 * 1024) {
          showToast(`${file.name} exceeds 1.5MB storage limit.`, 'error');
          continue;
        }
        try {
          const uploadedUrl = await uploadPropertyImage(file);
          setSelectedPhotos((prev) => [uploadedUrl, ...prev].slice(0, 4));
          showToast(`Uploaded ${file.name} to property storage.`, 'success');
        } catch (err) {
          showToast(
            err instanceof Error ? err.message : `Failed to upload ${file.name}.`,
            'error'
          );
        }
      }
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCity('Bhopal');
    setLocality('');
    setAddress('');
    setMonthlyRent('8500');
    setSecurityDeposit('8500');
    setPropertyType('PG');
    setGenderAllowed('Co-Living / Any');
    setRoomTypes(['Single Sharing', 'Double Sharing']);
    setFacilities(['Wi-Fi', 'Security', 'Furnished Room']);
    setAvailability('Available');
    setAvailableBeds('4');
    setNearbyHub('MANIT Bhopal');
    setDescription('');
    setSelectedPhotos([IMG_PG_STUDIO, IMG_HERO]);
    setErrors({});
  };

  const startEdit = (prop: Property) => {
    setEditingId(prop.id);
    setName(prop.name);
    setCity(prop.city);
    setLocality(prop.locality);
    setAddress(prop.address);
    setMonthlyRent(String(prop.monthlyRent));
    setSecurityDeposit(String(prop.securityDeposit));
    setPropertyType(prop.propertyType);
    setGenderAllowed(prop.genderAllowed);
    setRoomTypes(prop.roomTypes);
    setFacilities(prop.facilities);
    setAvailability(prop.availability);
    setAvailableBeds(String(prop.availableBeds));
    setNearbyHub(prop.nearbyHub);
    setFoodDetails(prop.foodDetails);
    setDescription(prop.description);
    setOwnerName(prop.ownerName);
    setOwnerPhone(prop.ownerPhone);
    setOwnerEmail(prop.ownerEmail);
    setSelectedPhotos(prop.images);
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const validate = (): boolean => {
    const next = validateListingForm({
      name,
      locality,
      address,
      monthlyRent,
      securityDeposit,
      availableBeds,
      roomTypeCount: roomTypes.length,
      description,
      ownerName,
      ownerPhone,
      ownerEmail,
    });
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    if (!editingId) {
      const cityHub = DESTINATION_HUBS.find((h) => h.city.toLowerCase() === nextCity.toLowerCase());
      setNearbyHub(cityHub ? cityHub.shortName : `${nextCity} Center`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      showToast('Please fix the highlighted form errors.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const matchedHub = findMatchingDestination(nearbyHub, DESTINATION_HUBS, properties);
      const baseCoords =
        matchedHub && matchedHub.city.toLowerCase() === city.toLowerCase()
          ? { lat: matchedHub.lat, lng: matchedHub.lng }
          : (CITY_COORDS[city] ?? { lat: 23.2599, lng: 77.4126 });
      const jitterLat = baseCoords.lat + (Math.random() - 0.5) * 0.008;
      const jitterLng = baseCoords.lng + (Math.random() - 0.5) * 0.008;

      if (editingId) {
        const existingProp = properties.find((p) => p.id === editingId);
        const locationChanged =
          existingProp &&
          (existingProp.city !== city ||
            existingProp.nearbyHub.toLowerCase() !== nearbyHub.trim().toLowerCase());

        await updateProperty(editingId, {
          name: name.trim(),
          city,
          locality: locality.trim(),
          address: address.trim(),
          ...(locationChanged
            ? { lat: Number(jitterLat.toFixed(4)), lng: Number(jitterLng.toFixed(4)) }
            : {}),
          monthlyRent: Number(monthlyRent),
          securityDeposit:
            securityDeposit.trim() !== '' ? Math.max(0, Number(securityDeposit)) : Number(monthlyRent),
          propertyType,
          genderAllowed,
          roomTypes,
          facilities,
          foodIncluded: facilities.includes('Food Included'),
          foodDetails: foodDetails.trim(),
          availability,
          availableBeds:
            availableBeds.trim() !== '' ? Math.max(0, Number(availableBeds)) : 1,
          nearbyHub: nearbyHub.trim() || `${city} Center`,
          description: description.trim(),
          ownerName: ownerName.trim(),
          ownerPhone: ownerPhone.trim(),
          ownerEmail: ownerEmail.trim(),
          images: selectedPhotos.length > 0 ? selectedPhotos : [IMG_PG_STUDIO],
        });
        resetForm();
        return;
      }

      const { property, duplicateFound } = await addProperty({
        name: name.trim(),
        city,
        locality: locality.trim(),
        address: address.trim(),
        lat: Number(jitterLat.toFixed(4)),
        lng: Number(jitterLng.toFixed(4)),
        monthlyRent: Number(monthlyRent),
        securityDeposit: Number(securityDeposit) || Number(monthlyRent),
        propertyType,
        roomTypes,
        genderAllowed,
        foodIncluded: facilities.includes('Food Included'),
        foodDetails: foodDetails.trim(),
        facilities,
        images: selectedPhotos.length > 0 ? selectedPhotos : [IMG_PG_STUDIO],
        ownerId: user.id,
        ownerName: ownerName.trim(),
        ownerPhone: ownerPhone.trim(),
        ownerWhatsapp: ownerPhone.replace(/\D/g, '') || '919826000888',
        ownerEmail: ownerEmail.trim(),
        availability,
        availableBeds: Number(availableBeds) || 3,
        nearbyHub: nearbyHub.trim() || `${city} Center`,
        description: description.trim(),
        houseRules: ['Valid student or employment ID required at check-in', '1-month prior move-out notice'],
        securityDetails: 'CCTV at building entrance and verified caretaker support.',
        featured: false,
      });
      if (property) {
        setDuplicateAlert(
          duplicateFound
            ? `Duplicate Alert: "${name.trim()}" matches an existing listing name or address in ${city}. It has been queued for Admin verification.`
            : null
        );
        resetForm();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold text-sky-700">Owner Portal · {user.name}</p>
          <h1 className="mt-1 text-3xl font-bold text-[#0F1E36] tracking-tight">
            List & Manage Your Rental Properties
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            New listings publish as Pending Verification until reviewed by an Admin, and undergo automatic duplicate checks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('explore')}
          className="px-4 py-2 text-xs font-semibold text-[#0F1E36] bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 whitespace-nowrap cursor-pointer"
        >
          View Live Marketplace
        </button>
      </div>

      {duplicateAlert && (
        <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>{duplicateAlert}</span>
          </div>
          <button
            type="button"
            onClick={() => setDuplicateAlert(null)}
            className="text-amber-700 hover:text-amber-950 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Add / Edit Property Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-lg font-bold text-[#0F1E36]">
              {editingId ? 'Edit Property Listing' : 'Add New Property'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="owner-field-1" className="block text-xs font-semibold text-slate-700 mb-1">
                Property Name *
              </label>
              <input id="owner-field-1"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Lakeview Executive PG"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              {errors['name'] && <p className="mt-1 text-xs text-rose-600">{errors['name']}</p>}
            </div>

            <div>
              <label htmlFor="owner-field-2" className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
              <select id="owner-field-2"
                value={city}
                onChange={(e) => handleCityChange(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {SUPPORTED_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="owner-field-3" className="block text-xs font-semibold text-slate-700 mb-1">
                Locality / Area *
              </label>
              <input id="owner-field-3"
                type="text"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="e.g. MP Nagar Zone II"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              {errors['locality'] && <p className="mt-1 text-xs text-rose-600">{errors['locality']}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="owner-field-4" className="block text-xs font-semibold text-slate-700 mb-1">
                Complete Address *
              </label>
              <input id="owner-field-4"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Plot/House number, Street, Landmark, PIN"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              {errors['address'] && <p className="mt-1 text-xs text-rose-600">{errors['address']}</p>}
            </div>

            <div>
              <label htmlFor="owner-field-5" className="block text-xs font-semibold text-slate-700 mb-1">
                Monthly Rent (₹) *
              </label>
              <input id="owner-field-5"
                type="number"
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
              {errors['monthlyRent'] && (
                <p className="mt-1 text-xs text-rose-600">{errors['monthlyRent']}</p>
              )}
            </div>

            <div>
              <label htmlFor="owner-field-6" className="block text-xs font-semibold text-slate-700 mb-1">
                Security Deposit (₹)
              </label>
              <input id="owner-field-6"
                type="number"
                min={0}
                value={securityDeposit}
                onChange={(e) => setSecurityDeposit(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
              {errors['securityDeposit'] && (
                <p className="mt-1 text-xs text-rose-600">{errors['securityDeposit']}</p>
              )}
            </div>

            <div>
              <label htmlFor="owner-field-7" className="block text-xs font-semibold text-slate-700 mb-1">
                Property Type
              </label>
              <select id="owner-field-7"
                value={propertyType}
                onChange={(e) => setPropertyType(oneOf(PROPERTY_TYPES, e.target.value, 'PG'))}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="PG">PG</option>
                <option value="Hostel">Hostel</option>
                <option value="Rental Room">Rental Room</option>
                <option value="Apartment">Apartment</option>
              </select>
            </div>

            <div>
              <label htmlFor="owner-field-8" className="block text-xs font-semibold text-slate-700 mb-1">
                Resident Policy
              </label>
              <select id="owner-field-8"
                value={genderAllowed}
                onChange={(e) => setGenderAllowed(oneOf(GENDER_POLICIES, e.target.value, 'Co-Living / Any'))}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Co-Living / Any">Co-Living / Any</option>
                <option value="Girls Only">Girls Only</option>
                <option value="Boys Only">Boys Only</option>
              </select>
            </div>

            <div>
              <label htmlFor="owner-field-9" className="block text-xs font-semibold text-slate-700 mb-1">
                Nearby College / IT Hub
              </label>
              <input id="owner-field-9"
                type="text"
                list="owner-hub-options"
                value={nearbyHub}
                onChange={(e) => setNearbyHub(e.target.value)}
                placeholder="e.g. MANIT Bhopal"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              <datalist id="owner-hub-options">
                {DESTINATION_HUBS.map((h) => (
                  <option key={h.id} value={h.shortName}>
                    {h.city}
                  </option>
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="owner-field-10" className="block text-xs font-semibold text-slate-700 mb-1">
                  Availability
                </label>
                <select id="owner-field-10"
                  value={availability}
                  onChange={(e) => setAvailability(oneOf(AVAILABILITY_STATUSES, e.target.value, 'Available'))}
                  className="w-full h-10 px-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Available">Available</option>
                  <option value="Limited Rooms">Limited Rooms</option>
                  <option value="Full">Full</option>
                </select>
              </div>
              <div>
                <label htmlFor="owner-field-11" className="block text-xs font-semibold text-slate-700 mb-1">
                  Open Beds
                </label>
                <input id="owner-field-11"
                  type="number"
                  min={0}
                  value={availableBeds}
                  onChange={(e) => setAvailableBeds(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
                />
                {errors['availableBeds'] && (
                  <p className="mt-1 text-xs text-rose-600">{errors['availableBeds']}</p>
                )}
              </div>
            </div>
          </div>

          <ListingOptionPickers
            roomTypes={roomTypes}
            onRoomTypesChange={setRoomTypes}
            roomTypesError={errors['roomTypes']}
            facilities={facilities}
            onFacilitiesChange={setFacilities}
            selectedPhotos={selectedPhotos}
            onPhotosChange={setSelectedPhotos}
            uploadingPhoto={uploadingPhoto}
            onPhotoUpload={handlePhotoUpload}
          />

          <div>
            <label htmlFor="owner-field-12" className="block text-xs font-semibold text-slate-700 mb-1">
              Property Description *
            </label>
            <textarea id="owner-field-12"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe room layout, commute distance, study environment, and nearby amenities..."
              className="w-full p-3 text-sm border border-slate-300 rounded-lg"
            />
            {errors['description'] && (
              <p className="mt-1 text-xs text-rose-600">{errors['description']}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label htmlFor="owner-field-13" className="block text-xs font-semibold text-slate-700 mb-1">
                Owner Name *
              </label>
              <input id="owner-field-13"
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="owner-field-14" className="block text-xs font-semibold text-slate-700 mb-1">
                Sample Contact *
              </label>
              <input id="owner-field-14"
                type="text"
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="owner-field-15" className="block text-xs font-semibold text-slate-700 mb-1">
                Owner Email
              </label>
              <input id="owner-field-15"
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg"
              />
              {errors['ownerEmail'] && (
                <p className="mt-1 text-xs text-rose-600">{errors['ownerEmail']}</p>
              )}
            </div>
          </div>
          {errors['owner'] && <p className="text-xs text-rose-600">{errors['owner']}</p>}

          <button
            type="submit"
            disabled={submitting || uploadingPhoto}
            className="w-full py-3 px-5 bg-[#0F1E36] hover:bg-[#162b4d] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              {submitting
                ? 'Saving...'
                : editingId
                  ? 'Save Listing Changes'
                  : 'Publish Property Listing'}
            </span>
          </button>
        </form>

        <OwnerListingsPanel
          ownerListings={ownerListings}
          incomingVisits={incomingVisits}
          onEdit={startEdit}
        />
      </div>
    </div>
  );
}

export const Route = createFileRoute('/owner')({
  head: () => ({
    meta: [
      { title: 'List Your Property — Smart Rental Finder' },
      { name: 'description', content: 'Owner dashboard to publish PG, hostel and room listings and manage visit requests.' },
      { property: 'og:title', content: 'List Your Property — Smart Rental Finder' },
      { property: 'og:description', content: 'Owner dashboard to publish PG, hostel and room listings and manage visit requests.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: OwnerDashboardPage,
});
