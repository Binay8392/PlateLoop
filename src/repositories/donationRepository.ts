/**
 * donationRepository.ts — Repository interface for food listing data access
 *
 * WHY a repository interface: By depending on this interface rather than
 * directly on Supabase, the rest of the application is decoupled from the
 * storage backend. Swapping Supabase for another DB, or running with a
 * mock store during local development, requires zero changes to UI or service
 * code — only the repository implementation changes.
 *
 * This pattern also makes unit testing trivial: inject a mock repository that
 * returns controlled data without touching a real database.
 */

import type {
  FoodListing,
  CreateDonationInput,
  UpdateDonationInput,
  ListingFilter,
  Organisation,
} from '../features/donations/types/donation';

// ─── Repository Interface ─────────────────────────────────────────────────────

export interface DonationRepository {
  /**
   * Fetch food listings, optionally filtered.
   */
  getDonations(filter?: ListingFilter): Promise<FoodListing[]>;

  /**
   * Fetch a single listing by ID. Returns null if not found.
   */
  getDonationById(id: string): Promise<FoodListing | null>;

  /**
   * Create a new donation listing for the given provider.
   *
   * @param providerId - ID of the authenticated provider
   * @param input      - Validated form data
   */
  createDonation(providerId: string, input: CreateDonationInput): Promise<FoodListing>;

  /**
   * Update an existing listing. Only the listing's own provider may call this.
   * Implementations must enforce ownership.
   *
   * @param id         - Listing ID to update
   * @param providerId - Must match listing.providerId
   * @param input      - Partial update data
   */
  updateDonation(
    id: string,
    providerId: string,
    input: UpdateDonationInput,
  ): Promise<FoodListing>;

  /**
   * Cancel a listing (sets status to CANCELLED).
   * Only the listing's own provider may cancel it.
   */
  cancelDonation(id: string, providerId: string): Promise<FoodListing>;

  /**
   * Accept a donation as a recipient organisation.
   * Sets status from AVAILABLE → ACCEPTED.
   *
   * @param listingId             - Food listing being accepted
   * @param recipientOrganisationId - ID of the accepting organisation
   */
  acceptDonation(
    listingId: string,
    recipientOrganisationId: string,
  ): Promise<FoodListing>;

  /**
   * Fetch all recipient organisations (used by matching engine loader).
   */
  getOrganisations(): Promise<Organisation[]>;

  /**
   * Fetch a single organisation by ID.
   */
  getOrganisationById(id: string): Promise<Organisation | null>;
}
