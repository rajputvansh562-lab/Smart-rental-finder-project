import type { ChangeEvent } from 'react';
import { Check, Upload } from 'lucide-react';
import { PropertyImage } from '@/components/rental/PropertyImage';
import {
  ALL_FACILITIES,
  IMG_APARTMENT,
  IMG_BOYS_PG,
  IMG_GIRLS_PG,
  IMG_HERO,
  IMG_HOSTEL,
  IMG_PG_STUDIO,
} from '@/data/rentalData';
import type { Facility, RoomType } from '@/types/rental';
import { ROOM_TYPES as ROOM_OPTIONS } from '@/types/rental-values';

const PRESET_PHOTOS = [
  { label: 'PG Studio', src: IMG_PG_STUDIO },
  { label: 'Girls PG', src: IMG_GIRLS_PG },
  { label: 'Boys PG', src: IMG_BOYS_PG },
  { label: 'Hostel Exterior', src: IMG_HOSTEL },
  { label: '1BHK Flat', src: IMG_APARTMENT },
  { label: 'Co-Living Lounge', src: IMG_HERO },
];

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item];
}

interface ListingOptionPickersProps {
  roomTypes: RoomType[];
  onRoomTypesChange: (next: RoomType[]) => void;
  roomTypesError: string | undefined;
  facilities: Facility[];
  onFacilitiesChange: (next: Facility[]) => void;
  selectedPhotos: string[];
  onPhotosChange: (next: string[]) => void;
  uploadingPhoto: boolean;
  onPhotoUpload: (event: ChangeEvent<HTMLInputElement>) => void;
}

/** Room-sharing, facility and photo choices of the listing form. */
export function ListingOptionPickers({
  roomTypes,
  onRoomTypesChange,
  roomTypesError,
  facilities,
  onFacilitiesChange,
  selectedPhotos,
  onPhotosChange,
  uploadingPhoto,
  onPhotoUpload,
}: ListingOptionPickersProps) {
  return (
    <>
      {/* Room Sharing Options */}
      <div>
        <p className="block text-xs font-semibold text-slate-700 mb-2">
          Room-Sharing Options *
        </p>
        <div className="flex flex-wrap gap-2">
          {ROOM_OPTIONS.map((room) => {
            const active = roomTypes.includes(room);
            return (
              <button
                key={room}
                type="button"
                onClick={() => onRoomTypesChange(toggle(roomTypes, room))}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1 cursor-pointer ${
                  active
                    ? 'bg-[#0F1E36] text-white border-[#0F1E36]'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {active && <Check className="w-3 h-3" />}
                <span>{room}</span>
              </button>
            );
          })}
        </div>
        {roomTypesError && <p className="mt-1 text-xs text-rose-600">{roomTypesError}</p>}
      </div>

      {/* Facilities */}
      <div>
        <p className="block text-xs font-semibold text-slate-700 mb-2">
          Available Facilities
        </p>
        <div className="flex flex-wrap gap-1.5">
          {ALL_FACILITIES.map((fac) => {
            const active = facilities.includes(fac);
            return (
              <button
                key={fac}
                type="button"
                onClick={() => onFacilitiesChange(toggle(facilities, fac))}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1 cursor-pointer ${
                  active
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {active && <Check className="w-3 h-3" />}
                <span>{fac}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Photos */}
      <div>
        <p className="block text-xs font-semibold text-slate-700 mb-2">
          Property Photographs (Upload or Choose Sample Gallery)
        </p>
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <label className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg inline-flex items-center gap-2 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploadingPhoto ? 'Uploading...' : 'Upload Image'}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploadingPhoto}
              onChange={onPhotoUpload}
              className="hidden"
            />
          </label>
          <span className="text-xs text-slate-500">or pick sample room photos:</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {PRESET_PHOTOS.map((item) => {
            const active = selectedPhotos.includes(item.src);
            return (
              <button
                key={item.label}
                type="button"
                onClick={() =>
                  onPhotosChange(
                    selectedPhotos.includes(item.src)
                      ? selectedPhotos.filter((s) => s !== item.src)
                      : [...selectedPhotos, item.src].slice(0, 4),
                  )
                }
                className={`rounded-lg overflow-hidden border-2 text-left cursor-pointer ${
                  active ? 'border-[#0F1E36]' : 'border-transparent opacity-70'
                }`}
              >
                <div className="aspect-[4/3]">
                  <PropertyImage src={item.src} alt={item.label} className="w-full h-full object-cover" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
