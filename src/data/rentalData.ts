import heroAsset from '@/assets/hero_modern_rental.jpg.asset.json';
import apartmentAsset from '@/assets/prop_apartment_flat.jpg.asset.json';
import boysPgAsset from '@/assets/prop_boys_pg.jpg.asset.json';
import girlsPgAsset from '@/assets/prop_girls_pg.jpg.asset.json';
import hostelAsset from '@/assets/prop_hostel_lounge.jpg.asset.json';
import pgStudioAsset from '@/assets/prop_pg_studio.jpg.asset.json';
import type { DestinationHub, Facility } from '@/types/rental';

export const IMG_HERO = heroAsset.url;
export const IMG_PG_STUDIO = pgStudioAsset.url;
export const IMG_GIRLS_PG = girlsPgAsset.url;
export const IMG_HOSTEL = hostelAsset.url;
export const IMG_APARTMENT = apartmentAsset.url;
export const IMG_BOYS_PG = boysPgAsset.url;

export const ALL_FACILITIES: Facility[] = [
  'Wi-Fi',
  'Food Included',
  'AC',
  'Laundry',
  'Parking',
  'Security',
  'CCTV',
  'Power Backup',
  'Attached Bathroom',
  'Furnished Room',
];

export const SUPPORTED_CITIES = ['Bhopal', 'Indore', 'Pune', 'Bengaluru', 'Delhi'] as const;

export const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  Bhopal: { lat: 23.2325, lng: 77.4344 },
  Indore: { lat: 22.7196, lng: 75.8577 },
  Pune: { lat: 18.5204, lng: 73.8567 },
  Bengaluru: { lat: 12.9352, lng: 77.6245 },
  Delhi: { lat: 28.6863, lng: 77.2111 },
};

export const DESTINATION_HUBS: DestinationHub[] = [
  {
    id: 'hub-manit',
    name: 'MANIT Bhopal (Maulana Azad NIT)',
    shortName: 'MANIT Bhopal',
    city: 'Bhopal',
    category: 'College',
    lat: 23.2145,
    lng: 77.4085,
  },
  {
    id: 'hub-mpnagar',
    name: 'MP Nagar Zone II Coaching & IT Hub',
    shortName: 'MP Nagar Zone II',
    city: 'Bhopal',
    category: 'Workplace',
    lat: 23.2332,
    lng: 77.4343,
  },
  {
    id: 'hub-aiims-bhopal',
    name: 'AIIMS Bhopal Medical Campus',
    shortName: 'AIIMS Bhopal',
    city: 'Bhopal',
    category: 'College',
    lat: 23.2072,
    lng: 77.4608,
  },
  {
    id: 'hub-lnct',
    name: 'LNCT & Raisen Road Campus',
    shortName: 'LNCT Bhopal',
    city: 'Bhopal',
    category: 'College',
    lat: 23.2512,
    lng: 77.5236,
  },
  {
    id: 'hub-tit',
    name: 'TIT College Bhopal (Technocrats Campus)',
    shortName: 'TIT College Bhopal',
    city: 'Bhopal',
    category: 'College',
    lat: 23.2554,
    lng: 77.4982,
  },
  {
    id: 'hub-vijaynagar',
    name: 'Vijay Nagar IT Square, Indore',
    shortName: 'Vijay Nagar Indore',
    city: 'Indore',
    category: 'Workplace',
    lat: 22.7533,
    lng: 75.8937,
  },
  {
    id: 'hub-davv',
    name: 'DAVV & Bhawarkua University Hub',
    shortName: 'Bhawarkua Indore',
    city: 'Indore',
    category: 'College',
    lat: 22.6889,
    lng: 75.8691,
  },
  {
    id: 'hub-hinjewadi',
    name: 'Hinjewadi Phase 1 IT Park, Pune',
    shortName: 'Hinjewadi IT Park',
    city: 'Pune',
    category: 'Workplace',
    lat: 18.5913,
    lng: 73.7389,
  },
  {
    id: 'hub-mit-kothrud',
    name: 'MIT-WPU Kothrud Campus, Pune',
    shortName: 'MIT-WPU Pune',
    city: 'Pune',
    category: 'College',
    lat: 18.5186,
    lng: 73.8147,
  },
  {
    id: 'hub-koramangala',
    name: 'Koramangala 4th Block Tech Hub',
    shortName: 'Koramangala Bengaluru',
    city: 'Bengaluru',
    category: 'Workplace',
    lat: 12.9352,
    lng: 77.6245,
  },
  {
    id: 'hub-ecity',
    name: 'Electronic City Phase 1, Bengaluru',
    shortName: 'Electronic City',
    city: 'Bengaluru',
    category: 'Workplace',
    lat: 12.8452,
    lng: 77.6602,
  },
  {
    id: 'hub-du-north',
    name: 'Delhi University North Campus',
    shortName: 'DU North Campus',
    city: 'Delhi',
    category: 'College',
    lat: 28.6882,
    lng: 77.2099,
  },
];

