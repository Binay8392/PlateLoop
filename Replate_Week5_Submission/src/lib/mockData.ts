/**
 * mockData.ts — Realistic demo data for local development
 *
 * All data is clearly labelled as demo/fictional.
 * Used by MockDonationRepository when Supabase is not configured.
 *
 * WHY include mock data: Allows the application to be evaluated immediately
 * after cloning without requiring Supabase credentials. The workflow works
 * end-to-end: create listing → match → accept → status change.
 */

import type { Organisation, FoodListing, UserProfile } from '../features/donations/types/donation';

// ─── Demo Users ───────────────────────────────────────────────────────────────

export const DEMO_USERS: UserProfile[] = [
  {
    id: 'user-provider-1',
    name: 'Arjun Mehta',
    email: 'arjun@grandhoteldelhi.com',
    role: 'PROVIDER',
    organisationId: 'org-provider-1',
    createdAt: '2026-01-15T10:00:00Z',
  },
  {
    id: 'user-provider-2',
    name: 'Priya Sharma',
    email: 'priya@freshbakehouse.com',
    role: 'PROVIDER',
    organisationId: 'org-provider-2',
    createdAt: '2026-02-10T09:00:00Z',
  },
  {
    id: 'user-recipient-1',
    name: 'Sunita Rao',
    email: 'sunita@hopecommunitykitchen.org',
    role: 'RECIPIENT',
    organisationId: 'org-hope-kitchen',
    createdAt: '2026-01-20T11:00:00Z',
  },
  {
    id: 'user-admin-1',
    name: 'Admin User',
    email: 'admin@replate.in',
    role: 'ADMIN',
    createdAt: '2026-01-01T00:00:00Z',
  },
];

// ─── Demo Organisations ───────────────────────────────────────────────────────

export const DEMO_ORGANISATIONS: Organisation[] = [
  // Provider organisations
  {
    id: 'org-provider-1',
    name: 'Grand Hotel Delhi',
    type: 'HOTEL',
    address: 'Connaught Place, New Delhi',
    latitude: 28.6315,
    longitude: 77.2167,
    capacity: 500,
    verified: true,
    createdAt: '2026-01-15T10:00:00Z',
  },
  {
    id: 'org-provider-2',
    name: 'Fresh Bake House',
    type: 'BAKERY',
    address: 'Lajpat Nagar, New Delhi',
    latitude: 28.5677,
    longitude: 77.2433,
    capacity: 200,
    verified: true,
    createdAt: '2026-02-10T09:00:00Z',
  },
  // Recipient organisations (fictional, clearly labelled as demo)
  {
    id: 'org-hope-kitchen',
    name: 'Hope Community Kitchen',
    type: 'SHELTER',
    address: 'Karol Bagh, New Delhi',
    latitude: 28.6519,
    longitude: 77.1909,
    capacity: 150,
    verified: true,
    createdAt: '2026-01-20T11:00:00Z',
  },
  {
    id: 'org-green-shelter',
    name: 'Green Shelter Foundation',
    type: 'NGO',
    address: 'Rohini, New Delhi',
    latitude: 28.7041,
    longitude: 77.1025,
    capacity: 80,
    verified: true,
    createdAt: '2026-01-22T08:00:00Z',
  },
  {
    id: 'org-city-food-bank',
    name: 'City Food Bank',
    type: 'FOOD_BANK',
    address: 'Nehru Place, New Delhi',
    latitude: 28.5491,
    longitude: 77.2530,
    capacity: 300,
    verified: true,
    createdAt: '2026-01-25T07:00:00Z',
  },
  {
    id: 'org-community-care',
    name: 'Community Care Foundation',
    type: 'NGO',
    address: 'Dwarka, New Delhi',
    latitude: 28.5921,
    longitude: 77.0460,
    capacity: 120,
    verified: true,
    createdAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 'org-helping-hands',
    name: 'Helping Hands Centre',
    type: 'SHELTER',
    address: 'Mayur Vihar, New Delhi',
    latitude: 28.6081,
    longitude: 77.2897,
    capacity: 60,
    verified: false, // unverified — intentional for testing lower availability score
    createdAt: '2026-02-05T12:00:00Z',
  },
];

// ─── Demo Food Listings ───────────────────────────────────────────────────────

/**
 * Generate a listing with timestamps relative to "now" so demo data remains
 * relevant whenever the app is opened.
 */
function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

export const DEMO_LISTINGS: FoodListing[] = [
  {
    id: 'listing-1',
    providerId: 'user-provider-1',
    providerName: 'Arjun Mehta',
    providerOrganisation: 'Grand Hotel Delhi',
    foodName: 'Vegetable Biryani',
    category: 'COOKED_MEAL',
    quantity: 80,
    unit: 'MEALS',
    preparedAt: hoursAgo(2),
    pickupDeadline: hoursFromNow(3),
    storageType: 'HOT_HOLD',
    latitude: 28.6315,
    longitude: 77.2167,
    address: 'Connaught Place, New Delhi',
    status: 'AVAILABLE',
    createdAt: hoursAgo(2),
    updatedAt: hoursAgo(2),
  },
  {
    id: 'listing-2',
    providerId: 'user-provider-1',
    providerName: 'Arjun Mehta',
    providerOrganisation: 'Grand Hotel Delhi',
    foodName: 'Assorted Bread Rolls',
    category: 'BAKED_GOODS',
    quantity: 120,
    unit: 'PACKETS',
    preparedAt: hoursAgo(1),
    pickupDeadline: hoursFromNow(8),
    storageType: 'AMBIENT',
    latitude: 28.6315,
    longitude: 77.2167,
    address: 'Connaught Place, New Delhi',
    status: 'AVAILABLE',
    createdAt: hoursAgo(1),
    updatedAt: hoursAgo(1),
  },
  {
    id: 'listing-3',
    providerId: 'user-provider-2',
    providerName: 'Priya Sharma',
    providerOrganisation: 'Fresh Bake House',
    foodName: 'Mixed Pastries & Cookies',
    category: 'BAKED_GOODS',
    quantity: 50,
    unit: 'BOXES',
    preparedAt: hoursAgo(3),
    pickupDeadline: hoursFromNow(5),
    storageType: 'AMBIENT',
    latitude: 28.5677,
    longitude: 77.2433,
    address: 'Lajpat Nagar, New Delhi',
    status: 'AVAILABLE',
    createdAt: hoursAgo(3),
    updatedAt: hoursAgo(3),
  },
  {
    id: 'listing-4',
    providerId: 'user-provider-1',
    providerName: 'Arjun Mehta',
    providerOrganisation: 'Grand Hotel Delhi',
    foodName: 'Dal Makhani & Rice',
    category: 'COOKED_MEAL',
    quantity: 60,
    unit: 'MEALS',
    preparedAt: hoursAgo(6),
    pickupDeadline: hoursAgo(1), // Already past deadline
    storageType: 'HOT_HOLD',
    latitude: 28.6315,
    longitude: 77.2167,
    address: 'Connaught Place, New Delhi',
    status: 'EXPIRED',
    createdAt: hoursAgo(6),
    updatedAt: hoursAgo(1),
  },
  {
    id: 'listing-5',
    providerId: 'user-provider-1',
    providerName: 'Arjun Mehta',
    providerOrganisation: 'Grand Hotel Delhi',
    foodName: 'Paneer Tikka',
    category: 'COOKED_MEAL',
    quantity: 40,
    unit: 'SERVINGS',
    preparedAt: hoursAgo(12),
    pickupDeadline: hoursFromNow(36),
    storageType: 'REFRIGERATED',
    latitude: 28.6315,
    longitude: 77.2167,
    address: 'Connaught Place, New Delhi',
    status: 'ACCEPTED',
    createdAt: hoursAgo(12),
    updatedAt: hoursAgo(8),
  },
];

// ─── Recipient-only organisations (for matching engine demos) ─────────────────

export const RECIPIENT_ORGANISATIONS: Organisation[] = DEMO_ORGANISATIONS.filter(
  (org) => ['SHELTER', 'NGO', 'FOOD_BANK'].includes(org.type),
);

export const MOCK_RECIPIENT_ORGS = RECIPIENT_ORGANISATIONS;

