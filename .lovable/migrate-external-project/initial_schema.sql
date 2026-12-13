-- Smart Rental Finder: schema migrated from the source project to Lovable Cloud.

CREATE TYPE public.app_role AS ENUM ('admin', 'owner', 'student');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  legacy_id text UNIQUE,
  name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  preferred_city text NOT NULL DEFAULT 'Bhopal',
  college_or_company text NOT NULL DEFAULT '',
  monthly_budget integer NOT NULL DEFAULT 9500,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);

CREATE TABLE public.properties (
  id text PRIMARY KEY,
  owner_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  city text NOT NULL,
  locality text NOT NULL,
  address text NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  monthly_rent integer NOT NULL,
  security_deposit integer NOT NULL,
  property_type text NOT NULL,
  room_types jsonb NOT NULL DEFAULT '[]'::jsonb,
  gender_allowed text NOT NULL,
  food_included boolean NOT NULL DEFAULT false,
  food_details text NOT NULL DEFAULT '',
  facilities jsonb NOT NULL DEFAULT '[]'::jsonb,
  images jsonb NOT NULL DEFAULT '[]'::jsonb,
  owner_name text NOT NULL,
  owner_phone text NOT NULL,
  owner_whatsapp text NOT NULL,
  owner_email text NOT NULL,
  owner_verified boolean NOT NULL DEFAULT false,
  verification_status text NOT NULL DEFAULT 'pending',
  verification_notes text,
  duplicate_suspected boolean NOT NULL DEFAULT false,
  rating double precision NOT NULL DEFAULT 4.5,
  review_count integer NOT NULL DEFAULT 0,
  availability text NOT NULL DEFAULT 'Available',
  available_beds integer NOT NULL DEFAULT 1,
  nearby_hub text NOT NULL,
  description text NOT NULL,
  house_rules jsonb NOT NULL DEFAULT '[]'::jsonb,
  security_details text NOT NULL DEFAULT '',
  featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX properties_owner_id_idx ON public.properties (owner_id);
CREATE INDEX properties_verification_status_idx ON public.properties (verification_status, created_at DESC);

CREATE TABLE public.reviews (
  id text PRIMARY KEY,
  property_id text NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  author text NOT NULL,
  role text NOT NULL DEFAULT 'Verified Student',
  rating double precision NOT NULL,
  categories jsonb,
  comment text NOT NULL,
  date text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reviews_property_id_idx ON public.reviews (property_id);
CREATE INDEX reviews_author_id_idx ON public.reviews (author_id);

CREATE TABLE public.favorites (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  property_id text NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT favorites_user_property_unique UNIQUE (user_id, property_id)
);
CREATE INDEX favorites_property_id_idx ON public.favorites (property_id);

CREATE TABLE public.visit_requests (
  id text PRIMARY KEY,
  property_id text NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  property_name text NOT NULL,
  owner_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  tenant_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  tenant_name text NOT NULL,
  tenant_email text NOT NULL,
  visit_date text NOT NULL,
  time_slot text NOT NULL,
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX visit_requests_property_id_idx ON public.visit_requests (property_id);
CREATE INDEX visit_requests_owner_id_idx ON public.visit_requests (owner_id);
CREATE INDEX visit_requests_tenant_id_idx ON public.visit_requests (tenant_id);

CREATE TABLE public.roommates (
  id text PRIMARY KEY,
  user_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  age integer NOT NULL DEFAULT 21,
  gender text NOT NULL DEFAULT 'Any',
  occupation text NOT NULL,
  institution_or_company text NOT NULL,
  city text NOT NULL,
  preferred_locality text NOT NULL,
  max_budget integer NOT NULL,
  room_sharing_preference text NOT NULL,
  lifestyle_tags jsonb NOT NULL DEFAULT '[]'::jsonb,
  diet_preference text NOT NULL,
  sleep_schedule text NOT NULL,
  cleanliness text NOT NULL DEFAULT 'Organized',
  hobbies jsonb NOT NULL DEFAULT '[]'::jsonb,
  bio text NOT NULL,
  move_in_month text NOT NULL,
  avatar_bg text,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.roommate_requests (
  id text PRIMARY KEY,
  target_profile_id text NOT NULL REFERENCES public.roommates(id) ON DELETE CASCADE,
  target_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_name text NOT NULL,
  sender_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  sender_profile_id text,
  sender_name text NOT NULL,
  sender_college text,
  sender_locality text,
  sender_budget integer,
  direction text NOT NULL DEFAULT 'sent',
  message text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX roommate_requests_target_profile_id_idx ON public.roommate_requests (target_profile_id);
CREATE INDEX roommate_requests_target_user_id_idx ON public.roommate_requests (target_user_id);
CREATE INDEX roommate_requests_sender_user_id_idx ON public.roommate_requests (sender_user_id);

CREATE TABLE public.property_reports (
  id text PRIMARY KEY,
  property_id text NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  property_name text NOT NULL,
  reason text NOT NULL,
  details text NOT NULL,
  reported_by text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX property_reports_property_id_idx ON public.property_reports (property_id);

-- Server-only settings (admin email). No client role can read it.
CREATE TABLE public.app_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Grants: the app reads through the Data API and writes only through server code.
GRANT SELECT ON public.properties, public.reviews, public.roommates TO anon;
GRANT SELECT ON public.profiles, public.user_roles, public.properties, public.reviews, public.favorites,
  public.visit_requests, public.roommates, public.roommate_requests, public.property_reports TO authenticated;
GRANT ALL ON public.profiles, public.user_roles, public.properties, public.reviews, public.favorites,
  public.visit_requests, public.roommates, public.roommate_requests, public.property_reports,
  public.app_settings TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visit_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roommates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roommate_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE POLICY "Users read own profile, admins read all" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "Users read own roles, admins read all" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "Visitors read verified properties" ON public.properties
  FOR SELECT TO anon
  USING (verification_status = 'verified');
CREATE POLICY "Members read verified or own properties, admins all" ON public.properties
  FOR SELECT TO authenticated
  USING (
    verification_status = 'verified'
    OR owner_id = (select auth.uid())
    OR (select public.has_role((select auth.uid()), 'admin'))
  );

CREATE POLICY "Visitors read approved reviews" ON public.reviews
  FOR SELECT TO anon
  USING (status = 'approved');
CREATE POLICY "Members read approved or own pending reviews, admins all" ON public.reviews
  FOR SELECT TO authenticated
  USING (
    status = 'approved'
    OR (status = 'pending' AND author_id = (select auth.uid()))
    OR (select public.has_role((select auth.uid()), 'admin'))
  );

CREATE POLICY "Users read own favorites" ON public.favorites
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "Tenants, owners and admins read visit requests" ON public.visit_requests
  FOR SELECT TO authenticated
  USING (
    tenant_id = (select auth.uid())
    OR owner_id = (select auth.uid())
    OR (select public.has_role((select auth.uid()), 'admin'))
  );

CREATE POLICY "Anyone can browse roommate profiles" ON public.roommates
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Senders, recipients and admins read roommate requests" ON public.roommate_requests
  FOR SELECT TO authenticated
  USING (
    sender_user_id = (select auth.uid())
    OR target_user_id = (select auth.uid())
    OR (select public.has_role((select auth.uid()), 'admin'))
  );

CREATE POLICY "Admins read listing reports" ON public.property_reports
  FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- New accounts get a profile and a student or owner role (never admin) from sign-up details.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  budget integer := 9500;
  chosen_role public.app_role := 'student';
BEGIN
  IF (meta->>'monthly_budget') ~ '^[0-9]{4,6}$' THEN
    budget := LEAST(100000, GREATEST(3000, (meta->>'monthly_budget')::integer));
  END IF;
  IF meta->>'role' = 'owner' THEN
    chosen_role := 'owner';
  END IF;

  INSERT INTO public.profiles (id, name, email, phone, preferred_city, college_or_company, monthly_budget)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(left(trim(COALESCE(meta->>'name', meta->>'full_name', '')), 120), ''), split_part(COALESCE(NEW.email, 'member'), '@', 1)),
    lower(COALESCE(NEW.email, '')),
    left(COALESCE(meta->>'phone', ''), 40),
    COALESCE(NULLIF(left(trim(COALESCE(meta->>'preferred_city', '')), 60), ''), 'Bhopal'),
    COALESCE(NULLIF(left(trim(COALESCE(meta->>'college_or_company', '')), 120), ''), 'Campus Member'),
    budget
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, chosen_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Admin account: the address the source project treated as the owner-admin.
INSERT INTO public.app_settings (key, value) VALUES ('admin_email', 'lodhimehak404@gmail.com');

-- Sample catalogue carried over from the source project.
INSERT INTO public.properties (id, owner_id, name, city, locality, address, lat, lng, monthly_rent, security_deposit, property_type, room_types, gender_allowed, food_included, food_details, facilities, images, owner_name, owner_phone, owner_whatsapp, owner_email, owner_verified, verification_status, verification_notes, duplicate_suspected, rating, review_count, availability, available_beds, nearby_hub, description, house_rules, security_details, featured, created_at) VALUES
  ('prop-bpl-01', NULL, 'Lakeview Scholar Girls PG', 'Bhopal', 'New Market / TT Nagar', 'Plot 14, South TT Nagar, Near MANIT Square, Bhopal, MP 462003', 23.2261, 77.4024, 7200, 7200, 'PG', '["Double Sharing","Triple Sharing"]'::jsonb, 'Girls Only', TRUE, '4 freshly cooked vegetarian meals daily (Breakfast, Lunch, Evening Tea, Dinner) with RO drinking water.', '["Wi-Fi","Food Included","Laundry","Security","CCTV","Power Backup","Furnished Room"]'::jsonb, '["/__l5e/assets-v1/c865832e-7552-4ae8-93a9-83882bbbd7f5/prop_girls_pg.jpg","/__l5e/assets-v1/691d7b19-bfec-4189-ba26-8f3b81bdee54/hero_modern_rental.jpg","/__l5e/assets-v1/68ad6360-04b2-450f-ae7f-a28fc3e827a0/prop_hostel_lounge.jpg"]'::jsonb, 'Sunita Deshmukh', '+91 98260 00101 (Sample)', '919826000101', 'sunita.stays@example.com', TRUE, 'verified', 'Verified address & owner ID (Demo Verification Record).', FALSE, 4.8, 2, 'Available', 5, 'MANIT Bhopal', 'Quiet, sunlight-filled girls PG located a 7-minute walk from MANIT Bhopal main gate. Features ergonomic study desks, biometric gate entry, and home-style mess meals.', '["Entry gate closes at 10:30 PM (late pass with prior notice)","No smoking or alcohol on premises","Visitors allowed only in ground floor lounge"]'::jsonb, '24/7 female warden on-site, biometric main gate, and HD CCTV across corridors.', TRUE, '2026-08-12T10:00:00Z'),
  ('prop-bpl-02', NULL, 'MP Nagar Executive Boys PG', 'Bhopal', 'MP Nagar Zone II', 'B-48, Zone II, Behind Sargam Cinema, MP Nagar, Bhopal, MP 462011', 23.2314, 77.4368, 8500, 8500, 'PG', '["Single Sharing","Double Sharing"]'::jsonb, 'Boys Only', TRUE, 'Breakfast, tiffin lunch, and dinner included. Special Sunday menu.', '["Wi-Fi","Food Included","AC","Laundry","Parking","CCTV","Power Backup","Attached Bathroom","Furnished Room"]'::jsonb, '["/__l5e/assets-v1/0689fa94-2cf4-4008-b478-da9f8d0fad53/prop_boys_pg.jpg","/__l5e/assets-v1/2b839dd1-aba0-4edf-a329-00356538af83/prop_pg_studio.jpg","/__l5e/assets-v1/68ad6360-04b2-450f-ae7f-a28fc3e827a0/prop_hostel_lounge.jpg"]'::jsonb, 'Rajesh Chaturvedi', '+91 98260 00102 (Sample)', '919826000102', 'mpnagar.pg@example.com', TRUE, 'verified', 'Verified commercial PG permit (Demo Verification Record).', FALSE, 4.6, 1, 'Available', 4, 'MP Nagar Zone II', 'Designed for UPSC/GATE aspirants and young IT professionals in MP Nagar. Sound-insulated study corners, dual-band fiber internet, and covered two-wheeler parking.', '["Quiet study hours from 10:00 PM to 6:00 AM","Two-wheeler parking sticker mandatory","1-month notice prior to move-out"]'::jsonb, 'Night guard, smart card access, and fire extinguishers on every floor.', TRUE, '2026-08-18T10:00:00Z'),
  ('prop-bpl-03', NULL, 'Udaan Student Hostel Courtyard', 'Bhopal', 'Kolar Road', 'Sector C, Chunabhatti, Kolar Road, Bhopal, MP 462016', 23.2015, 77.4192, 5600, 5000, 'Hostel', '["Double Sharing","Triple Sharing"]'::jsonb, 'Boys Only', TRUE, 'Full student mess with 3 daily meals plus evening chai.', '["Wi-Fi","Food Included","Laundry","Parking","Security","CCTV","Power Backup"]'::jsonb, '["/__l5e/assets-v1/68ad6360-04b2-450f-ae7f-a28fc3e827a0/prop_hostel_lounge.jpg","/__l5e/assets-v1/0689fa94-2cf4-4008-b478-da9f8d0fad53/prop_boys_pg.jpg","/__l5e/assets-v1/691d7b19-bfec-4189-ba26-8f3b81bdee54/hero_modern_rental.jpg"]'::jsonb, 'Vikram Patidar', '+91 98260 00103 (Sample)', '919826000103', 'udaan.hostel@example.com', FALSE, 'pending', 'Awaiting document confirmation from owner.', FALSE, 4.4, 1, 'Available', 9, 'MANIT Bhopal', 'Affordable, lively student hostel featuring a landscaped courtyard, bicycle racks, 24/7 reading hall, and direct bus connectivity to MANIT and AIIMS.', '["No loud music after 10:30 PM","Mess timings strictly observed","Keep bicycles in designated racks"]'::jsonb, '24/7 security desk, visitor register, and perimeter CCTV.', FALSE, '2026-08-21T10:00:00Z'),
  ('prop-bpl-04', NULL, 'Arera Crest Studio Rooms', 'Bhopal', 'Arera Colony', 'E-4/118, 10 Number Market, Arera Colony, Bhopal, MP 462016', 23.2188, 77.4369, 11800, 15000, 'Rental Room', '["Private Room","Single Sharing"]'::jsonb, 'Co-Living / Any', FALSE, 'Self-cooking pantry access plus optional tiffin tie-up (₹2,800/mo).', '["Wi-Fi","AC","Parking","Security","CCTV","Power Backup","Attached Bathroom","Furnished Room"]'::jsonb, '["/__l5e/assets-v1/2b839dd1-aba0-4edf-a329-00356538af83/prop_pg_studio.jpg","/__l5e/assets-v1/1023620d-6b4e-4207-ae24-2bd27bb7cde4/prop_apartment_flat.jpg","/__l5e/assets-v1/691d7b19-bfec-4189-ba26-8f3b81bdee54/hero_modern_rental.jpg"]'::jsonb, 'Meera Kulkarni', '+91 98260 00104 (Sample)', '919826000104', 'areracrest@example.com', TRUE, 'verified', NULL, FALSE, 4.9, 1, 'Limited Rooms', 2, 'MP Nagar Zone II', 'Private boutique studio rooms in leafy Arera Colony with zero curfew, dedicated workstation, inverter AC, and cafes 2 minutes away.', '["No curfew restrictions","Guests allowed until 9:00 PM","Keep common pantry clean"]'::jsonb, 'Keyless keypad door locks and 24-hour street-facing CCTV.', TRUE, '2026-09-01T10:00:00Z'),
  ('prop-bpl-05', NULL, 'Saket Nagar Medico Residence', 'Bhopal', 'Saket Nagar', '9-A, Saket Nagar, Near AIIMS Gate 2, Bhopal, MP 462024', 23.2094, 77.4545, 7800, 7800, 'PG', '["Single Sharing","Double Sharing"]'::jsonb, 'Girls Only', TRUE, 'Nutritious vegetarian meals, late-night dinner warmers for medical interns.', '["Wi-Fi","Food Included","AC","Laundry","Security","CCTV","Attached Bathroom","Furnished Room"]'::jsonb, '["/__l5e/assets-v1/c865832e-7552-4ae8-93a9-83882bbbd7f5/prop_girls_pg.jpg","/__l5e/assets-v1/2b839dd1-aba0-4edf-a329-00356538af83/prop_pg_studio.jpg","/__l5e/assets-v1/68ad6360-04b2-450f-ae7f-a28fc3e827a0/prop_hostel_lounge.jpg"]'::jsonb, 'Dr. Kavita Sharma', '+91 98260 00105 (Sample)', '919826000105', 'saket.medico@example.com', TRUE, 'verified', NULL, FALSE, 4.7, 1, 'Available', 3, 'AIIMS Bhopal', 'Tailored for AIIMS Bhopal medical students and nursing interns, just 800m from Gate 2. Quiet daytime sleeping policy for night-shift residents.', '["Daytime quiet hours respected","Hospital ID verification on check-in","Zero brokerage"]'::jsonb, 'Resident female caretaker, intercom in every room, CCTV.', FALSE, '2026-09-05T10:00:00Z'),
  ('prop-bpl-06', NULL, 'Indrapuri Tech Loft 1BHK', 'Bhopal', 'Indrapuri', 'C-22, Sector C, Indrapuri, BHEL Road, Bhopal, MP 462022', 23.2498, 77.4655, 9800, 12000, 'Apartment', '["Private Room","Double Sharing"]'::jsonb, 'Co-Living / Any', FALSE, 'Full modular kitchen with induction cooktop, fridge, and RO filter.', '["Wi-Fi","Parking","CCTV","Power Backup","Attached Bathroom","Furnished Room"]'::jsonb, '["/__l5e/assets-v1/1023620d-6b4e-4207-ae24-2bd27bb7cde4/prop_apartment_flat.jpg","/__l5e/assets-v1/691d7b19-bfec-4189-ba26-8f3b81bdee54/hero_modern_rental.jpg","/__l5e/assets-v1/2b839dd1-aba0-4edf-a329-00356538af83/prop_pg_studio.jpg"]'::jsonb, 'Harshvardhan Dubey', '+91 98260 00106 (Sample)', '919826000106', 'indrapuri.loft@example.com', FALSE, 'pending', NULL, FALSE, 4.5, 1, 'Available', 2, 'LNCT Bhopal', 'Independent furnished 1BHK apartment ideal for two friends or a working professional near BHEL and Raisen Road college corridor.', '["Electricity charged at actual meter reading","No sub-letting","Family or student ID required"]'::jsonb, 'Gated society block with night security guard.', FALSE, '2026-09-10T10:00:00Z'),
  ('prop-bpl-07', NULL, 'Anand Vihar Girls PG & Mess', 'Bhopal', 'Anand Nagar / TIT Road', 'Lane 2, Anand Nagar, 300m from TIT College Gate, Bhopal, MP 462021', 23.2562, 77.4961, 5500, 5500, 'PG', '["Double Sharing","Triple Sharing"]'::jsonb, 'Girls Only', TRUE, '3 home-style vegetarian meals daily + evening tea and RO water included.', '["Wi-Fi","Food Included","Security","CCTV","Power Backup","Furnished Room"]'::jsonb, '["/__l5e/assets-v1/c865832e-7552-4ae8-93a9-83882bbbd7f5/prop_girls_pg.jpg","/__l5e/assets-v1/68ad6360-04b2-450f-ae7f-a28fc3e827a0/prop_hostel_lounge.jpg","/__l5e/assets-v1/691d7b19-bfec-4189-ba26-8f3b81bdee54/hero_modern_rental.jpg"]'::jsonb, 'Sunita Deshmukh', '+91 98260 00107 (Sample)', '919826000107', 'anandvihar.pg@example.com', TRUE, 'verified', 'Verified campus-proximity PG near TIT College Bhopal (Demo Record).', FALSE, 4.7, 1, 'Available', 6, 'TIT College Bhopal', 'Safe, budget-friendly girls PG just a 3-minute walk from TIT College Bhopal. Includes unlimited high-speed Wi-Fi, freshly cooked meals, and 24/7 resident female warden.', '["Entry gate closes at 10:00 PM","Parent approval for weekend outpass","Zero brokerage"]'::jsonb, '24/7 female warden, biometric entry, and corridor CCTV.', TRUE, '2026-09-12T10:00:00Z'),
  ('prop-bpl-08', NULL, 'Patel Nagar Scholar Girls Stay', 'Bhopal', 'Patel Nagar / Raisen Road', 'Plot 19, Patel Nagar, Near TIT & LNCT Corridor, Bhopal, MP 462022', 23.2519, 77.4895, 5900, 5900, 'PG', '["Double Sharing","Triple Sharing"]'::jsonb, 'Girls Only', TRUE, 'Breakfast, tiffin lunch, and hot dinner included.', '["Wi-Fi","Food Included","Laundry","Security","CCTV","Furnished Room"]'::jsonb, '["/__l5e/assets-v1/68ad6360-04b2-450f-ae7f-a28fc3e827a0/prop_hostel_lounge.jpg","/__l5e/assets-v1/c865832e-7552-4ae8-93a9-83882bbbd7f5/prop_girls_pg.jpg","/__l5e/assets-v1/2b839dd1-aba0-4edf-a329-00356538af83/prop_pg_studio.jpg"]'::jsonb, 'Kavita Saxena', '+91 98260 00108 (Sample)', '919826000108', 'patelnagar.stay@example.com', TRUE, 'verified', 'Verified residential stay near TIT College Bhopal (Demo Record).', FALSE, 4.5, 1, 'Available', 4, 'TIT College Bhopal', 'Well-ventilated girls PG on Raisen Road with dedicated study tables, washing machine access, and 100 Mbps fiber Wi-Fi.', '["Quiet study hours after 10 PM","Visitors in common hall only","College ID required"]'::jsonb, 'Biometric gate lock and 24/7 CCTV surveillance.', FALSE, '2026-09-13T10:00:00Z'),
  ('prop-ind-01', NULL, 'Vijay Nagar Horizon Co-Living', 'Indore', 'Vijay Nagar', 'Scheme 54, PU-4, Near Brilliant Convention Centre, Indore, MP 452010', 22.7568, 75.8962, 9200, 9200, 'PG', '["Single Sharing","Double Sharing"]'::jsonb, 'Co-Living / Any', TRUE, 'Healthy Malwa & North Indian meals twice daily + weekend brunch.', '["Wi-Fi","Food Included","AC","Laundry","Parking","Security","CCTV","Power Backup","Attached Bathroom","Furnished Room"]'::jsonb, '["/__l5e/assets-v1/691d7b19-bfec-4189-ba26-8f3b81bdee54/hero_modern_rental.jpg","/__l5e/assets-v1/2b839dd1-aba0-4edf-a329-00356538af83/prop_pg_studio.jpg","/__l5e/assets-v1/1023620d-6b4e-4207-ae24-2bd27bb7cde4/prop_apartment_flat.jpg"]'::jsonb, 'Prashant Mahajan', '+91 98260 00201 (Sample)', '919826000201', 'horizon.indore@example.com', TRUE, 'verified', NULL, FALSE, 4.8, 1, 'Available', 6, 'Vijay Nagar Indore', 'Premium co-living PG in the heart of Indore’s IT & startup hub. Features a coworking lounge, rooftop terrace, and weekly housekeeping.', '["Co-living floors separated by wing","Biometric entry 24/7","No smoking inside rooms"]'::jsonb, '24/7 guards, smart locks, and CCTV monitoring.', TRUE, '2026-09-14T10:00:00Z'),
  ('prop-ind-02', NULL, 'Bhawarkua Scholars Hostel', 'Indore', 'Bhawarkua', '42, Vishnupuri Colony, Bhawarkua Main Road, Indore, MP 452001', 22.6914, 75.8648, 6200, 6000, 'Hostel', '["Double Sharing","Triple Sharing"]'::jsonb, 'Girls Only', TRUE, 'Pure veg home-style tiffin & dining hall meals included.', '["Wi-Fi","Food Included","Laundry","Security","CCTV","Power Backup","Furnished Room"]'::jsonb, '["/__l5e/assets-v1/68ad6360-04b2-450f-ae7f-a28fc3e827a0/prop_hostel_lounge.jpg","/__l5e/assets-v1/c865832e-7552-4ae8-93a9-83882bbbd7f5/prop_girls_pg.jpg","/__l5e/assets-v1/0689fa94-2cf4-4008-b478-da9f8d0fad53/prop_boys_pg.jpg"]'::jsonb, 'Alka Jain', '+91 98260 00202 (Sample)', '919826000202', 'bhawarkua.hostel@example.com', FALSE, 'pending', NULL, FALSE, 4.5, 1, 'Available', 7, 'Bhawarkua Indore', 'Safe, cheerful hostel right in Indore’s university hub, steps away from DAVV campus and BRTS iBus stop.', '["Curfew 10:00 PM","Parents informed on overnight leave","No outside visitors inside rooms"]'::jsonb, 'Female warden, biometric turnstile, and 16 CCTV cameras.', FALSE, '2026-09-19T10:00:00Z'),
  ('prop-pun-01', NULL, 'Hinjewadi SkyDeck Co-Living', 'Pune', 'Hinjewadi Phase 1', 'Blue Ridge Approach Road, Phase 1, Hinjewadi, Pune, MH 411057', 18.5879, 73.7426, 11500, 15000, 'PG', '["Single Sharing","Double Sharing"]'::jsonb, 'Co-Living / Any', TRUE, 'Breakfast & dinner buffet + weekend Maharashtrian & South Indian specials.', '["Wi-Fi","Food Included","AC","Laundry","Parking","Security","CCTV","Power Backup","Attached Bathroom","Furnished Room"]'::jsonb, '["/__l5e/assets-v1/2b839dd1-aba0-4edf-a329-00356538af83/prop_pg_studio.jpg","/__l5e/assets-v1/1023620d-6b4e-4207-ae24-2bd27bb7cde4/prop_apartment_flat.jpg","/__l5e/assets-v1/691d7b19-bfec-4189-ba26-8f3b81bdee54/hero_modern_rental.jpg"]'::jsonb, 'Saurabh Gokhale', '+91 98260 00301 (Sample)', '919826000301', 'skydeck.pune@example.com', TRUE, 'verified', NULL, FALSE, 4.7, 1, 'Available', 4, 'Hinjewadi IT Park', 'Modern IT-professional stay minutes from Infosys & Wipro campuses in Hinjewadi Phase 1. Includes housekeeping, gym corner, and backup DG power.', '["Zero lock-in after 3 months","Guest stay charges ₹400/night","No loud parties post 11 PM"]'::jsonb, 'RFID access cards, 24/7 security guard, CCTV.', TRUE, '2026-09-24T10:00:00Z'),
  ('prop-pun-02', NULL, 'Kothrud Scholar Haven', 'Pune', 'Kothrud', 'Paud Road, Near MIT College Road, Kothrud, Pune, MH 411038', 18.5162, 73.8179, 8400, 10000, 'Hostel', '["Double Sharing","Triple Sharing"]'::jsonb, 'Boys Only', TRUE, '2 wholesome meals daily + morning poha/upma breakfast.', '["Wi-Fi","Food Included","Laundry","Parking","Security","CCTV","Furnished Room"]'::jsonb, '["/__l5e/assets-v1/0689fa94-2cf4-4008-b478-da9f8d0fad53/prop_boys_pg.jpg","/__l5e/assets-v1/68ad6360-04b2-450f-ae7f-a28fc3e827a0/prop_hostel_lounge.jpg","/__l5e/assets-v1/2b839dd1-aba0-4edf-a329-00356538af83/prop_pg_studio.jpg"]'::jsonb, 'Nitin Bhosale', '+91 98260 00302 (Sample)', '919826000302', 'kothrud.haven@example.com', FALSE, 'pending', NULL, FALSE, 4.4, 1, 'Limited Rooms', 2, 'MIT-WPU Pune', 'Clean student hostel 400 meters from MIT-WPU Kothrud gate with dedicated library room and two-wheeler parking.', '["11:00 PM gate timing","College ID required","No electric heaters inside rooms"]'::jsonb, 'Warden on duty, CCTV at entry and stairwells.', FALSE, '2026-09-28T10:00:00Z'),
  ('prop-blr-01', NULL, 'Koramangala 4th Block Studio', 'Bengaluru', 'Koramangala', '80 Feet Road, 4th Block, Koramangala, Bengaluru, KA 560034', 12.9378, 77.6281, 14500, 20000, 'Apartment', '["Private Room","Single Sharing"]'::jsonb, 'Co-Living / Any', FALSE, 'Private kitchenette with induction stove; optional meal subscription available.', '["Wi-Fi","AC","Laundry","Parking","Security","CCTV","Power Backup","Attached Bathroom","Furnished Room"]'::jsonb, '["/__l5e/assets-v1/1023620d-6b4e-4207-ae24-2bd27bb7cde4/prop_apartment_flat.jpg","/__l5e/assets-v1/691d7b19-bfec-4189-ba26-8f3b81bdee54/hero_modern_rental.jpg","/__l5e/assets-v1/2b839dd1-aba0-4edf-a329-00356538af83/prop_pg_studio.jpg"]'::jsonb, 'Karthik Rao', '+91 98260 00401 (Sample)', '919826000401', 'koramangala.studios@example.com', TRUE, 'verified', NULL, FALSE, 4.9, 1, 'Available', 3, 'Koramangala Bengaluru', 'Sunlit furnished studio flat in startup-central Koramangala 4th Block. 100 Mbps dual-ISP fiber backup for uninterrupted WFH calls.', '["No curfew","Pet-friendly small pets on approval","1-month deposit refund guarantee"]'::jsonb, '24/7 security guard, smart lock, video door phone.', TRUE, '2026-10-02T10:00:00Z'),
  ('prop-blr-02', NULL, 'E-City Metro View PG', 'Bengaluru', 'Electronic City Phase 1', 'Neeladri Nagar, Electronic City Phase 1, Bengaluru, KA 560100', 12.8421, 77.6558, 8900, 9000, 'PG', '["Double Sharing","Triple Sharing","Single Sharing"]'::jsonb, 'Girls Only', TRUE, 'South & North Indian breakfast, lunch box, and hot dinner daily.', '["Wi-Fi","Food Included","Laundry","Security","CCTV","Power Backup","Attached Bathroom","Furnished Room"]'::jsonb, '["/__l5e/assets-v1/c865832e-7552-4ae8-93a9-83882bbbd7f5/prop_girls_pg.jpg","/__l5e/assets-v1/68ad6360-04b2-450f-ae7f-a28fc3e827a0/prop_hostel_lounge.jpg","/__l5e/assets-v1/691d7b19-bfec-4189-ba26-8f3b81bdee54/hero_modern_rental.jpg"]'::jsonb, 'Lakshmi Narayanan', '+91 98260 00402 (Sample)', '919826000402', 'ecity.pg@example.com', TRUE, 'verified', NULL, FALSE, 4.6, 1, 'Available', 5, 'Electronic City', 'Well-connected women’s PG on Neeladri Road, 600 meters from major tech campuses in Electronic City Phase 1.', '["Biometric check-in","Washing machine slots on floor","Quiet hours after 10:30 PM"]'::jsonb, '24/7 female security staff, CCTV coverage, emergency buzzer.', FALSE, '2026-10-08T10:00:00Z'),
  ('prop-del-01', NULL, 'Kamla Nagar Campus Square PG', 'Delhi', 'Kamla Nagar / North Campus', 'Block E-18, Kamla Nagar, Near Hansraj College, Delhi 110007', 28.6819, 77.2041, 10500, 10500, 'PG', '["Single Sharing","Double Sharing"]'::jsonb, 'Girls Only', TRUE, '4 hygienic meals a day including evening snacks & milk.', '["Wi-Fi","Food Included","AC","Laundry","Security","CCTV","Power Backup","Attached Bathroom","Furnished Room"]'::jsonb, '["/__l5e/assets-v1/c865832e-7552-4ae8-93a9-83882bbbd7f5/prop_girls_pg.jpg","/__l5e/assets-v1/2b839dd1-aba0-4edf-a329-00356538af83/prop_pg_studio.jpg","/__l5e/assets-v1/691d7b19-bfec-4189-ba26-8f3b81bdee54/hero_modern_rental.jpg"]'::jsonb, 'Ritu Malhotra', '+91 98260 00501 (Sample)', '919826000501', 'kamlanagar.pg@example.com', TRUE, 'verified', NULL, FALSE, 4.8, 1, 'Limited Rooms', 2, 'DU North Campus', 'Premier DU North Campus girls PG just 4 minutes from Vishwavidyalaya Metro and Hansraj College. Equipped with split ACs and RO water coolers.', '["Entry by 10:00 PM","No male visitors beyond reception","100% power backup for AC & lights"]'::jsonb, 'Female warden 24x7, biometric door lock, police-verified staff.', TRUE, '2026-10-12T10:00:00Z'),
  ('prop-del-02', NULL, 'Mukherjee Nagar Study Room Stay', 'Delhi', 'Mukherjee Nagar', 'Batra Cinema Lane, Mukherjee Nagar, Delhi 110009', 28.7054, 77.2134, 7600, 7600, 'Rental Room', '["Single Sharing","Private Room"]'::jsonb, 'Boys Only', FALSE, 'Optional hygienic tiffin service available at ₹3,000/month.', '["Wi-Fi","AC","Security","CCTV","Power Backup","Furnished Room"]'::jsonb, '["/__l5e/assets-v1/0689fa94-2cf4-4008-b478-da9f8d0fad53/prop_boys_pg.jpg","/__l5e/assets-v1/2b839dd1-aba0-4edf-a329-00356538af83/prop_pg_studio.jpg","/__l5e/assets-v1/68ad6360-04b2-450f-ae7f-a28fc3e827a0/prop_hostel_lounge.jpg"]'::jsonb, 'Sandeep Chaudhary', '+91 98260 00502 (Sample)', '919826000502', 'mukherjee.rooms@example.com', FALSE, 'pending', NULL, FALSE, 4.3, 1, 'Available', 4, 'DU North Campus', 'Focused single study rooms tailored for civil services and SSC aspirants with built-in bookshelves, study lamps, and silent corridors.', '["Library silence on all floors","Rent due by 5th of each month","ID proof mandatory"]'::jsonb, 'Caretaker on ground floor and 24/7 corridor cameras.', FALSE, '2026-10-15T10:00:00Z');

INSERT INTO public.reviews (id, property_id, author_id, author, role, rating, categories, comment, date, status) VALUES
  ('rev-1', 'prop-bpl-01', NULL, 'Ananya Verma', 'B.Tech Student, MANIT', 5, '{"cleanliness":5,"food":4.8,"facilities":5,"ownerBehaviour":5,"overall":5}'::jsonb, 'Super walkable to MANIT and the food is genuinely hygienic. High-speed Wi-Fi never drops during online labs.', '2026-10-14', 'approved'),
  ('rev-2', 'prop-bpl-01', NULL, 'Riya Tiwari', 'MBA Aspirant', 4.6, '{"cleanliness":4.7,"food":4.5,"facilities":4.6,"ownerBehaviour":4.6,"overall":4.6}'::jsonb, 'Bright twin-sharing rooms with ample cupboard space and reliable power backup.', '2026-09-22', 'approved'),
  ('rev-3', 'prop-bpl-02', NULL, 'Karan Joshi', 'Software Trainee', 4.7, '{"cleanliness":4.6,"food":4.5,"facilities":4.8,"ownerBehaviour":4.8,"overall":4.7}'::jsonb, 'Walking distance to coaching centers and Rani Kamlapati railway station.', '2026-11-02', 'approved'),
  ('rev-4', 'prop-bpl-03', NULL, 'Siddharth Mishra', 'Civil Engineering Student', 4.4, '{"cleanliness":4.3,"food":4.4,"facilities":4.4,"ownerBehaviour":4.5,"overall":4.4}'::jsonb, 'Best value under ₹6,000 in Bhopal with great reading room.', '2026-10-05', 'approved'),
  ('rev-5', 'prop-bpl-04', NULL, 'Nikhil Soni', 'Product Designer (Remote)', 4.9, '{"cleanliness":5,"food":4.5,"facilities":5,"ownerBehaviour":5,"overall":4.9}'::jsonb, 'Quiet neighborhood, fast fiber Wi-Fi, and ergonomic chair already in the room.', '2026-11-18', 'approved'),
  ('rev-6', 'prop-bpl-05', NULL, 'Pooja Rathore', 'MBBS Student, AIIMS Bhopal', 4.7, '{"cleanliness":4.8,"food":4.6,"facilities":4.7,"ownerBehaviour":4.8,"overall":4.7}'::jsonb, 'Super close to campus and they save dinner when clinics run late.', '2026-10-29', 'approved'),
  ('rev-7', 'prop-bpl-06', NULL, 'Aman Khare', 'CSE Final Year, LNCT', 4.5, '{"cleanliness":4.5,"food":4,"facilities":4.6,"ownerBehaviour":4.7,"overall":4.5}'::jsonb, 'Great private flat alternative to cramped hostels.', '2026-11-08', 'approved'),
  ('rev-16', 'prop-bpl-07', NULL, 'Neha Choudhary', 'B.Tech CSE, TIT College Bhopal', 4.7, '{"cleanliness":4.7,"food":4.8,"facilities":4.6,"ownerBehaviour":4.8,"overall":4.7}'::jsonb, 'Super affordable under ₹6,000 with reliable Wi-Fi and home-like mess food right near TIT gate.', '2026-11-21', 'approved'),
  ('rev-17', 'prop-bpl-08', NULL, 'Sakshi Verma', 'MCA Student, TIT Bhopal', 4.5, '{"cleanliness":4.6,"food":4.4,"facilities":4.5,"ownerBehaviour":4.6,"overall":4.5}'::jsonb, 'Walking distance to bus stop and TIT campus, laundry machine is a big plus.', '2026-11-10', 'approved'),
  ('rev-8', 'prop-ind-01', NULL, 'Devansh Agrawal', 'QA Engineer', 4.8, '{"cleanliness":4.9,"food":4.7,"facilities":4.9,"ownerBehaviour":4.8,"overall":4.8}'::jsonb, '5 minutes from my office in Vijay Nagar and the coworking lounge is awesome.', '2026-11-12', 'approved'),
  ('rev-9', 'prop-ind-02', NULL, 'Shruti Chouhan', 'B.Com Honors, DAVV', 4.5, '{"cleanliness":4.5,"food":4.6,"facilities":4.4,"ownerBehaviour":4.5,"overall":4.5}'::jsonb, 'Clean rooms and super convenient for college classes.', '2026-10-01', 'approved'),
  ('rev-10', 'prop-pun-01', NULL, 'Pratik Kulkarni', 'Full-Stack Developer', 4.8, '{"cleanliness":4.8,"food":4.6,"facilities":4.9,"ownerBehaviour":4.8,"overall":4.8}'::jsonb, 'Walked to my tech park every morning—saved 90 minutes of Pune traffic.', '2026-11-20', 'approved'),
  ('rev-11', 'prop-pun-02', NULL, 'Omkar Patil', 'B.Des Student, MIT-WPU', 4.4, '{"cleanliness":4.4,"food":4.2,"facilities":4.5,"ownerBehaviour":4.5,"overall":4.4}'::jsonb, 'Super close to MIT campus and Vanaz metro station.', '2026-10-18', 'approved'),
  ('rev-12', 'prop-blr-01', NULL, 'Sneha Nair', 'Product Manager', 4.9, '{"cleanliness":5,"food":4.5,"facilities":5,"ownerBehaviour":5,"overall":4.9}'::jsonb, 'Zero brokerage and the dual-ISP Wi-Fi saved my sprint demos.', '2026-11-25', 'approved'),
  ('rev-13', 'prop-blr-02', NULL, 'Divya Menon', 'Systems Engineer', 4.6, '{"cleanliness":4.6,"food":4.8,"facilities":4.5,"ownerBehaviour":4.6,"overall":4.6}'::jsonb, 'Very safe locality and delicious South Indian breakfast.', '2026-10-28', 'approved'),
  ('rev-14', 'prop-del-01', NULL, 'Ishita Kapoor', 'Economics (Hons), DU', 4.9, '{"cleanliness":4.9,"food":4.8,"facilities":4.9,"ownerBehaviour":5,"overall":4.9}'::jsonb, 'Literally 5 minutes from college and the metro station.', '2026-11-15', 'approved'),
  ('rev-15', 'prop-del-02', NULL, 'Vivek Yadav', 'UPSC Aspirant', 4.3, '{"cleanliness":4.2,"food":4,"facilities":4.5,"ownerBehaviour":4.4,"overall":4.3}'::jsonb, 'Quiet environment and affordable for a single private study room.', '2026-10-19', 'approved');

INSERT INTO public.roommates (id, user_id, display_name, age, gender, occupation, institution_or_company, city, preferred_locality, max_budget, room_sharing_preference, lifestyle_tags, diet_preference, sleep_schedule, cleanliness, hobbies, bio, move_in_month, avatar_bg, is_demo) VALUES
  ('rm-01', NULL, 'Rohan S. (Demo)', 20, 'Male', 'B.Tech CSE (3rd Year)', 'MANIT Bhopal', 'Bhopal', 'TT Nagar / MP Nagar', 7500, 'Double Sharing', '["Non-Smoker","Quiet Study","Early Riser","Wi-Fi Essential"]'::jsonb, 'Vegetarian', 'Early Bird', 'Very Neat', '["Coding","Badminton","Chess","Reading"]'::jsonb, 'Looking for a neat, studious roommate to split a furnished 2-sharing room or 1BHK near MANIT Bhopal.', 'January 2027', 'from-[#0F1E36] to-sky-700', TRUE),
  ('rm-02', NULL, 'Aditi K. (Demo)', 21, 'Female', 'MBBS Student', 'AIIMS Bhopal', 'Bhopal', 'Saket Nagar / Habibganj', 8500, 'Double Sharing', '["Non-Smoker","Clean & Tidy","Quiet Hours","Vegetarian"]'::jsonb, 'Vegetarian', 'Night Owl', 'Very Neat', '["Sketching","Classical Music","Yoga"]'::jsonb, 'Medical student with hospital rotations—looking for a respectful female roommate near AIIMS Gate 2.', 'Immediate', 'from-sky-700 to-cyan-600', TRUE),
  ('rm-03', NULL, 'Siddharth P. (Demo)', 23, 'Male', 'Associate Software Engineer', 'Hinjewadi Phase 1 IT Park', 'Pune', 'Hinjewadi / Wakad', 11000, 'Double Sharing', '["WFH Hybrid","Non-Smoker","Gym & Fitness","Cooking Friendly"]'::jsonb, 'Flexible', 'Flexible', 'Organized', '["Gym & Fitness","Trekking","Cricket","Podcasts"]'::jsonb, 'Working hybrid 3 days at office. Seeking a chill roommate to share a 2BHK or twin executive PG room.', 'February 2027', 'from-slate-800 to-sky-700', TRUE),
  ('rm-04', NULL, 'Megha R. (Demo)', 24, 'Female', 'Product Analyst', 'Koramangala Startup Hub', 'Bengaluru', 'Koramangala / HSR Layout', 13500, 'Single Sharing', '["Pet Friendly","Non-Smoker","Quiet Weeknights","Fiber Internet"]'::jsonb, 'Flexible', 'Night Owl', 'Very Neat', '["Coffee Brewing","Photography","Running","Indie Films"]'::jsonb, 'Looking for a female flatmate for a 2BHK where each person gets a private room and shared kitchen.', 'January 2027', 'from-indigo-900 to-sky-600', TRUE),
  ('rm-05', NULL, 'Nandini M. (Demo)', 19, 'Female', 'B.A. Economics (Hons)', 'DU North Campus', 'Delhi', 'Kamla Nagar / Hudson Lane', 9500, 'Double Sharing', '["Bookworm","Vegetarian","Early Riser","Zero Curfew Preferred"]'::jsonb, 'Vegetarian', 'Early Bird', 'Organized', '["Debating","Reading","Journaling","Cycling"]'::jsonb, 'DU student searching for a friendly roommate near Vishwavidyalaya metro with mess/food included.', 'Immediate', 'from-sky-800 to-emerald-700', TRUE),
  ('rm-06', NULL, 'Yashwant T. (Demo)', 22, 'Male', 'Java Developer Trainee', 'Vijay Nagar IT Corridor', 'Indore', 'Vijay Nagar', 8000, 'Double Sharing', '["Non-Smoker","Organized","Tech Enthusiast","Parking Needed"]'::jsonb, 'Vegetarian', 'Flexible', 'Organized', '["Coding","Table Tennis","Music"]'::jsonb, 'Relocating to Indore for my first tech role; looking for a roommate near Scheme 54 / Brilliant Convention Centre.', 'January 2027', 'from-[#0F1E36] to-slate-700', TRUE),
  ('rm-07', NULL, 'Priya V. (Demo)', 20, 'Female', 'B.Tech CSE (2nd Year)', 'TIT College Bhopal', 'Bhopal', 'Anand Nagar / Patel Nagar', 6000, 'Double Sharing', '["Quiet Study","Vegetarian","Wi-Fi Essential","Early Riser"]'::jsonb, 'Vegetarian', 'Early Bird', 'Very Neat', '["Coding","Music","Badminton"]'::jsonb, 'Studying at TIT College Bhopal and looking for a friendly twin-sharing PG roommate under ₹6,000 near Anand Nagar.', 'Immediate', 'from-sky-700 to-indigo-800', TRUE);

INSERT INTO public.visit_requests (id, property_id, property_name, owner_id, tenant_id, tenant_name, tenant_email, visit_date, time_slot, notes, status) VALUES
  ('vis-01', 'prop-bpl-01', 'Lakeview Scholar Girls PG', NULL, NULL, 'Aarav Sharma (Demo)', 'aarav.student@smartrentalfinder.in', '2026-12-18', '11:00 AM - 12:00 PM', 'Checking twin-sharing room availability for sister.', 'pending');

INSERT INTO public.property_reports (id, property_id, property_name, reason, details, reported_by, status) VALUES
  ('rep-01', 'prop-bpl-03', 'Udaan Student Hostel Courtyard', 'Verification Document Pending', 'Sample alert: Owner electricity bill verification pending admin check.', 'System Safety Monitor (Demo)', 'open');

