export interface ListingFormValues {
  name: string;
  locality: string;
  address: string;
  monthlyRent: string;
  securityDeposit: string;
  availableBeds: string;
  roomTypeCount: number;
  description: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
}

/** Returns one message per invalid field of the listing form, keyed by field. */
export function validateListingForm(values: ListingFormValues): Record<string, string> {
  const next: Record<string, string> = {};
  if (values.name.trim().length < 3) next['name'] = 'Property name must be at least 3 characters.';
  if (!values.locality.trim()) next['locality'] = 'Locality is required.';
  if (values.address.trim().length < 8) next['address'] = 'Please provide a complete address.';
  const rent = Number(values.monthlyRent);
  if (!rent || rent < 2000 || rent > 100000) {
    next['monthlyRent'] = 'Enter valid rent between ₹2,000 and ₹1,00,000.';
  }
  const deposit = Number(values.securityDeposit);
  if (values.securityDeposit.trim() !== '' && (Number.isNaN(deposit) || deposit < 0)) {
    next['securityDeposit'] = 'Security deposit cannot be negative.';
  }
  const beds = Number(values.availableBeds);
  if (values.availableBeds.trim() !== '' && (Number.isNaN(beds) || beds < 0)) {
    next['availableBeds'] = 'Open beds cannot be negative.';
  }
  if (values.roomTypeCount === 0) next['roomTypes'] = 'Select at least one room option.';
  if (values.description.trim().length < 15) {
    next['description'] = 'Description must be at least 15 characters.';
  }
  if (!values.ownerName.trim() || !values.ownerPhone.trim()) {
    next['owner'] = 'Owner name and contact phone are required.';
  }
  const email = values.ownerEmail.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    next['ownerEmail'] = 'Enter a valid email address.';
  }
  return next;
}
