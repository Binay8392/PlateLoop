-- ==========================================================
-- REPLATE PLATFORM — INITIAL DATABASE MIGRATION
-- Database Migration File: 20260909000000_initial_schema.sql
-- Target Database: PostgreSQL 15+ / Supabase
-- Description: Schema for surplus food redistribution, matching engine support,
--              user profiles, organizations, and Row Level Security policies.
-- ==========================================================

-- ----------------------------------------------------------
-- 1. EXTENSIONS
-- ----------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------
-- 2. TABLES
-- ----------------------------------------------------------

-- 2.1 Profiles Table (Connects with Supabase Auth users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('PROVIDER', 'RECIPIENT', 'ADMIN')),
  organization_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2.2 Recipient & Donor Organizations Table
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('SHELTER', 'NGO', 'FOOD_BANK', 'CANTEEN', 'RESTAURANT', 'HOTEL', 'BAKERY', 'OTHER')),
  address TEXT,
  latitude DOUBLE PRECISION CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude DOUBLE PRECISION CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  capacity NUMERIC CHECK (capacity IS NULL OR capacity >= 0),
  verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add Foreign Key constraint for organization_id in profiles after organizations table is defined
ALTER TABLE public.profiles 
  DROP CONSTRAINT IF EXISTS fk_profiles_organization,
  ADD CONSTRAINT fk_profiles_organization FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE SET NULL;

-- 2.3 Food Listings Table
CREATE TABLE IF NOT EXISTS public.food_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL,
  food_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('COOKED_MEAL', 'BAKED_GOODS', 'RAW_PRODUCE', 'DAIRY', 'PACKAGED_FOOD', 'BEVERAGES', 'MIXED', 'OTHER')),
  quantity NUMERIC NOT NULL CHECK (quantity > 0),
  unit TEXT NOT NULL CHECK (unit IN ('MEALS', 'KG', 'LITRES', 'SERVINGS', 'BOXES', 'PACKETS')),
  prepared_at TIMESTAMPTZ NOT NULL,
  pickup_deadline TIMESTAMPTZ NOT NULL,
  storage_type TEXT NOT NULL CHECK (storage_type IN ('AMBIENT', 'REFRIGERATED', 'FROZEN', 'HOT_HOLD')),
  latitude DOUBLE PRECISION CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude DOUBLE PRECISION CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'ACCEPTED', 'PICKUP_ASSIGNED', 'COLLECTED', 'DELIVERED', 'EXPIRED', 'CANCELLED')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT check_pickup_deadline_after_prepared CHECK (pickup_deadline > prepared_at)
);

-- 2.4 Donation Matches Table
CREATE TABLE IF NOT EXISTS public.donation_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  food_listing_id UUID NOT NULL REFERENCES public.food_listings(id) ON DELETE CASCADE,
  recipient_organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  distance_km DOUBLE PRECISION,
  capacity_score NUMERIC,
  urgency_score NUMERIC,
  compatibility_score NUMERIC,
  availability_score NUMERIC,
  match_score NUMERIC,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ----------------------------------------------------------
-- 3. INDEXES
-- ----------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_food_listings_status ON public.food_listings(status);
CREATE INDEX IF NOT EXISTS idx_food_listings_provider_id ON public.food_listings(provider_id);
CREATE INDEX IF NOT EXISTS idx_food_listings_category ON public.food_listings(category);
CREATE INDEX IF NOT EXISTS idx_food_listings_created_at ON public.food_listings(created_at);
CREATE INDEX IF NOT EXISTS idx_food_listings_pickup_deadline ON public.food_listings(pickup_deadline);

CREATE INDEX IF NOT EXISTS idx_organizations_type ON public.organizations(type);
CREATE INDEX IF NOT EXISTS idx_organizations_verified ON public.organizations(verified);

CREATE INDEX IF NOT EXISTS idx_donation_matches_food_listing_id ON public.donation_matches(food_listing_id);
CREATE INDEX IF NOT EXISTS idx_donation_matches_recipient_org_id ON public.donation_matches(recipient_organization_id);

-- ----------------------------------------------------------
-- 4. TRIGGER FOR UPDATED_AT TIMESTAMP
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_food_listings_updated_at ON public.food_listings;
CREATE TRIGGER trigger_food_listings_updated_at
BEFORE UPDATE ON public.food_listings
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ----------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donation_matches ENABLE ROW LEVEL SECURITY;

-- 5.1 Profiles Policies
CREATE POLICY "Public read profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id OR auth.uid() IS NULL);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- 5.2 Organizations Policies
CREATE POLICY "Public read organizations" ON public.organizations FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert organizations" ON public.organizations FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update organizations" ON public.organizations FOR UPDATE USING (true);

-- 5.3 Food Listings Policies
CREATE POLICY "Public read food listings" ON public.food_listings FOR SELECT USING (true);
CREATE POLICY "Providers can insert food listings" ON public.food_listings FOR INSERT WITH CHECK (true);
CREATE POLICY "Providers can update food listings" ON public.food_listings FOR UPDATE USING (true);

-- 5.4 Donation Matches Policies
CREATE POLICY "Public read donation matches" ON public.donation_matches FOR SELECT USING (true);
CREATE POLICY "Authenticated insert donation matches" ON public.donation_matches FOR INSERT WITH CHECK (true);
