/**
 * mockDonationRepository.ts — In-memory repository for local development
 *
 * Implements DonationRepository using in-memory arrays initialised from
 * DEMO_LISTINGS and DEMO_ORGANISATIONS.  Data is mutable for the lifetime
 * of the browser session but not persisted across refreshes.
 *
 * WHY this approach:
 *   - Zero external dependencies — works without any credentials.
 *   - Full workflow support: create, update, cancel, accept all work.
 *   - Deterministic — tests can depend on DEMO data.
 *   - Swap for SupabaseDonationRepository by changing one line in AuthContext.
 */

import type { DonationRepository } from './donationRepository';
import type {
  FoodListing,
  CreateDonationInput,
  UpdateDonationInput,
  ListingFilter,
  Organisation,
} from '../features/donations/types/donation';
import { isValidTransition } from '../features/donations/types/donation';
import { DEMO_LISTINGS, DEMO_ORGANISATIONS } from '../lib/mockData';
import { NotFoundError, UnauthorisedError, StateTransitionError } from '../lib/errors';


// Deep-clone demo data so mutations don't affect the imported constants
function cloneListings(): FoodListing[] {
  return DEMO_LISTINGS.map((l) => ({ ...l }));
}

function cloneOrgs(): Organisation[] {
  return DEMO_ORGANISATIONS.map((o) => ({ ...o }));
}

let _listings: FoodListing[] = cloneListings();
let _organisations: Organisation[] = cloneOrgs();

/** Reset state — used in tests to get a clean slate */
export function resetMockStore(): void {
  _listings = cloneListings();
  _organisations = cloneOrgs();
}

/** Simple UUID generator (browser-safe, no crypto dependency required) */
function generateId(): string {
  return `mock-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export class MockDonationRepository implements DonationRepository {
  // ─── Read ──────────────────────────────────────────────────────────────────

  async getDonations(filter?: ListingFilter): Promise<FoodListing[]> {
    let results = [..._listings];

    if (filter?.status) {
      const statuses = Array.isArray(filter.status) ? filter.status : [filter.status];
      results = results.filter((l) => statuses.includes(l.status));
    }
    if (filter?.category) {
      results = results.filter((l) => l.category === filter.category);
    }
    if (filter?.providerId) {
      results = results.filter((l) => l.providerId === filter.providerId);
    }
    if (filter?.minQuantity != null) {
      results = results.filter((l) => l.quantity >= filter.minQuantity!);
    }
    if (filter?.maxQuantity != null) {
      results = results.filter((l) => l.quantity <= filter.maxQuantity!);
    }

    // Sort by most recently created first
    return results.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  async getDonationById(id: string): Promise<FoodListing | null> {
    return _listings.find((l) => l.id === id) ?? null;
  }

  // ─── Write ─────────────────────────────────────────────────────────────────

  async createDonation(
    providerId: string,
    input: CreateDonationInput,
  ): Promise<FoodListing> {
    // Resolve provider's organisation name for display (best-effort)
    const providerOrg = _organisations.find((o) =>
      // Simple heuristic: match org that the provider is associated with
      // In real Supabase repo this comes from a join on profiles.organisation_id
      o.type === 'HOTEL' || o.type === 'RESTAURANT' || o.type === 'BAKERY',
    );

    const now = new Date().toISOString();
    const newListing: FoodListing = {
      id: generateId(),
      providerId,
      providerName: 'Demo Provider',
      providerOrganisation: providerOrg?.name,
      status: 'AVAILABLE',
      createdAt: now,
      updatedAt: now,
      ...input,
    };

    _listings.unshift(newListing); // prepend so it appears at the top of lists
    return { ...newListing };
  }

  async updateDonation(
    id: string,
    providerId: string,
    input: UpdateDonationInput,
  ): Promise<FoodListing> {
    const idx = _listings.findIndex((l) => l.id === id);
    if (idx === -1) throw new NotFoundError('Listing not found');

    const listing = _listings[idx];
    if (listing.providerId !== providerId) {
      throw new UnauthorisedError('Unauthorised: you can only edit your own listings');
    }
    if (listing.status !== 'AVAILABLE') {
      throw new StateTransitionError('Only AVAILABLE listings can be edited');
    }

    const updated: FoodListing = {
      ...listing,
      ...input,
      updatedAt: new Date().toISOString(),
    };
    _listings[idx] = updated;
    return { ...updated };
  }

  async cancelDonation(id: string, providerId: string): Promise<FoodListing> {
    const idx = _listings.findIndex((l) => l.id === id);
    if (idx === -1) throw new NotFoundError('Listing not found');

    const listing = _listings[idx];
    if (listing.providerId !== providerId) {
      throw new UnauthorisedError('Unauthorised: you can only cancel your own listings');
    }
    if (!isValidTransition(listing.status, 'CANCELLED')) {
      throw new StateTransitionError(`Cannot cancel a listing with status: ${listing.status}`);
    }

    const updated: FoodListing = {
      ...listing,
      status: 'CANCELLED',
      updatedAt: new Date().toISOString(),
    };
    _listings[idx] = updated;
    return { ...updated };
  }

  async acceptDonation(
    listingId: string,
    recipientOrganisationId: string,
  ): Promise<FoodListing> {
    const idx = _listings.findIndex((l) => l.id === listingId);
    if (idx === -1) throw new NotFoundError('Listing not found');

    const listing = _listings[idx];
    if (!isValidTransition(listing.status, 'ACCEPTED')) {
      throw new StateTransitionError(
        `Cannot accept a listing with status: ${listing.status}. Only AVAILABLE listings can be accepted.`,
      );
    }

    // Verify organisation exists
    const org = _organisations.find((o) => o.id === recipientOrganisationId);
    if (!org) throw new NotFoundError('Recipient organisation not found');

    const updated: FoodListing = {
      ...listing,
      status: 'ACCEPTED',
      updatedAt: new Date().toISOString(),
    };
    _listings[idx] = updated;
    return { ...updated };
  }


  // ─── Organisations ─────────────────────────────────────────────────────────

  async getOrganisations(): Promise<Organisation[]> {
    return [..._organisations];
  }

  async getOrganisationById(id: string): Promise<Organisation | null> {
    return _organisations.find((o) => o.id === id) ?? null;
  }

  resetMockData(): void {
    resetMockStore();
  }
}

