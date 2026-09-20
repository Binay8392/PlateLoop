/**
 * donationService.ts — Business logic coordinator for the donations feature
 *
 * This service sits between the UI/hooks and the repository.
 * Responsibilities:
 *   - Validate input using Zod before hitting the repository
 *   - Convert form data types to domain types
 *   - Call the matching engine to produce ranked recipients
 *   - Handle and translate errors for UI consumption
 *
 * The service does NOT contain UI logic (no React state, no JSX).
 * It depends on the DonationRepository interface, not any specific implementation.
 */

import type { DonationRepository } from '../../../repositories/donationRepository';
import { donationSchema, type DonationFormData } from '../validation/donationSchema';
import type { FoodListing, CreateDonationInput, UpdateDonationInput, ListingFilter } from '../types/donation';
import { rankRecipients } from '../../matching/matchingEngine';
import type { RankedMatch, FoodListingForMatching } from '../../matching/types';
import { ValidationError } from '../../../lib/errors';


export class DonationService {
  private readonly repository: DonationRepository;

  constructor(repository: DonationRepository) {
    this.repository = repository;
  }


  // ─── Queries ─────────────────────────────────────────────────────────────

  async getDonations(filter?: ListingFilter): Promise<FoodListing[]> {
    return this.repository.getDonations(filter);
  }

  async getDonationById(id: string): Promise<FoodListing | null> {
    return this.repository.getDonationById(id);
  }

  async getMyDonations(providerId: string): Promise<FoodListing[]> {
    return this.repository.getDonations({ providerId });
  }

  async getAvailableDonations(filter?: Omit<ListingFilter, 'status'>): Promise<FoodListing[]> {
    return this.repository.getDonations({ ...filter, status: 'AVAILABLE' });
  }

  // ─── Commands ────────────────────────────────────────────────────────────

  /**
   * Validate and create a new donation listing.
   *
   * Runs Zod validation before calling the repository so that invalid data
   * never reaches the database layer.
   *
   * @throws Error with a user-friendly message on validation or DB failure
   */
  async createDonation(
    providerId: string,
    formData: DonationFormData,
  ): Promise<FoodListing> {
    // Re-validate on the service layer (defence-in-depth: UI may also validate)
    const result = donationSchema.safeParse(formData);
    if (!result.success) {
      const firstError = result.error.issues[0]?.message ?? 'Invalid donation data';
      throw new ValidationError(firstError);
    }


    const input: CreateDonationInput = result.data;
    return this.repository.createDonation(providerId, input);
  }

  /**
   * Update an existing listing. Only the owning provider may update.
   */
  async updateDonation(
    id: string,
    providerId: string,
    partial: UpdateDonationInput,
  ): Promise<FoodListing> {
    return this.repository.updateDonation(id, providerId, partial);
  }

  /**
   * Cancel a listing. Validates the status transition.
   */
  async cancelDonation(id: string, providerId: string): Promise<FoodListing> {
    return this.repository.cancelDonation(id, providerId);
  }

  /**
   * Accept a donation as a recipient organisation.
   * Status transitions from AVAILABLE → ACCEPTED.
   */
  async acceptDonation(
    listingId: string,
    recipientOrganisationId: string,
  ): Promise<FoodListing> {
    return this.repository.acceptDonation(listingId, recipientOrganisationId);
  }

  // ─── Matching ────────────────────────────────────────────────────────────

  /**
   * Compute ranked recipient matches for a food listing.
   *
   * Fetches all verified recipient organisations, converts the listing to
   * the matching engine's input format, and returns ranked results.
   *
   * The matching engine itself is pure — no DB calls happen inside it.
   */
  async getMatchesForListing(
    listing: FoodListing,
    referenceTime: Date = new Date(),
  ): Promise<RankedMatch[]> {
    const allOrgs = await this.repository.getOrganisations();

    // Only match against recipient-type organisations that are verified
    const recipientOrgs = allOrgs.filter(
      (org) =>
        ['SHELTER', 'NGO', 'FOOD_BANK', 'OTHER'].includes(org.type) &&
        org.verified,
    );

    if (recipientOrgs.length === 0) return [];

    // Map FoodListing → FoodListingForMatching (matching engine input type)
    const listingForMatching: FoodListingForMatching = {
      id: listing.id,
      foodName: listing.foodName,
      category: listing.category,
      quantity: listing.quantity,
      unit: listing.unit,
      preparedAt: new Date(listing.preparedAt),
      pickupDeadline: new Date(listing.pickupDeadline),
      storageType: listing.storageType,
      latitude: listing.latitude,
      longitude: listing.longitude,
    };

    return rankRecipients(listingForMatching, recipientOrgs, referenceTime);
  }
}
