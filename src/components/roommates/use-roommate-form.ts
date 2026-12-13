import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import type { RoomType } from '@/types/rental';

/** The roommate profile form's fields, prefilled from the member's saved profile. */
export function useRoommateForm() {
  const { myRoommateProfile, user } = useApp();

  const [displayName, setDisplayName] = useState(
    myRoommateProfile?.displayName || user?.name?.split(' ')[0] || ''
  );
  const [collegeOrWorkplace, setCollegeOrWorkplace] = useState(
    myRoommateProfile?.institutionOrCompany || user?.collegeOrCompany || 'TIT College Bhopal'
  );
  const [preferredCity, setPreferredCity] = useState(
    myRoommateProfile?.city || user?.preferredCity || 'Bhopal'
  );
  const [preferredLocality, setPreferredLocality] = useState(
    myRoommateProfile?.preferredLocality || 'Anand Nagar / MP Nagar'
  );
  const [monthlyBudget, setMonthlyBudget] = useState(
    myRoommateProfile?.maxBudget || user?.monthlyBudget || 7500
  );
  const [sharingType, setSharingType] = useState<RoomType>(
    myRoommateProfile?.roomSharingPreference || 'Double Sharing'
  );
  const [moveInDate, setMoveInDate] = useState(
    myRoommateProfile?.moveInMonth || '2027-01-15'
  );
  const [foodPreference, setFoodPreference] = useState<'Vegetarian' | 'Non-Vegetarian' | 'Flexible'>(
    myRoommateProfile?.dietPreference || 'Vegetarian'
  );
  const [studySleepPref, setStudySleepPref] = useState<'Early Bird' | 'Night Owl' | 'Flexible'>(
    myRoommateProfile?.sleepSchedule || 'Early Bird'
  );
  const [cleanlinessPref, setCleanlinessPref] = useState<'Very Neat' | 'Organized' | 'Relaxed'>(
    myRoommateProfile?.cleanliness || 'Very Neat'
  );
  const [hobbiesInput, setHobbiesInput] = useState(
    myRoommateProfile?.hobbies?.join(', ') || 'Coding, Badminton, Music, Reading'
  );
  const [genderPref, setGenderPref] = useState<'Male' | 'Female' | 'Any'>(
    myRoommateProfile?.gender || 'Any'
  );
  const [bioInput, setBioInput] = useState(
    myRoommateProfile?.bio ||
      'Looking for a respectful, tidy roommate with matching study hours and shared monthly budget.'
  );

  return {
    displayName,
    setDisplayName,
    collegeOrWorkplace,
    setCollegeOrWorkplace,
    preferredCity,
    setPreferredCity,
    preferredLocality,
    setPreferredLocality,
    monthlyBudget,
    setMonthlyBudget,
    sharingType,
    setSharingType,
    moveInDate,
    setMoveInDate,
    foodPreference,
    setFoodPreference,
    studySleepPref,
    setStudySleepPref,
    cleanlinessPref,
    setCleanlinessPref,
    hobbiesInput,
    setHobbiesInput,
    genderPref,
    setGenderPref,
    bioInput,
    setBioInput,
  };
}

export type RoommateForm = ReturnType<typeof useRoommateForm>;
