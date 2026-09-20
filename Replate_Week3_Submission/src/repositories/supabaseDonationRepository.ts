/**
 * supabaseDonationRepository.ts — Supabase-backed repository implementation
 *
 * Implements DonationRepository using @supabase/supabase-js.
 * Row Level Security (defined in the migration) is the primary access control
 * layer; this file does NOT duplicate security checks — it relies on RLS
 * to reject unauthorised operations at the database level.
 *
 * Error handling: Supabase errors are caught here and re-thrown as plain
 * Error objects with user-friendly messages, so the service/UI layer never
 * sees raw Supabase error objects.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { DonationRepository } from './donationRepository';
import type {
  FoodListing,
  CreateDonationInput,
  UpdateDonationInput,
  ListingFilter,
  Organisation,
} from '../features/donations/types/donation';
import { isValidTransition } from '../features/donations/types/donation';

// ─── DB row → domain type mappers ─────────────────────────────────────────────

function mapRowToListing(row: Record<string, unknown>): FoodListing {
  return {
    id: row.id as string,
    providerId: row.provider_id as string,
    foodName: row.food_name as string,
    category: row.category as FoodListing['category'],
    quantity: Number(row.quantity),
    unit: row.unit as FoodListing['unit'],
    preparedAt: row.prepared_at as string,
    pickupDeadline: row.pickup_deadline as string,
    storageType: row.storage_type as FoodListing['storageType'],
    latitude: row.latitude as number | undefined,
    longitude: row.longitude as number | undefined,
    address: row.address as string | undefined,
    status: row.status as FoodListing['status'],
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function mapRowToOrganisation(row: Record<string, unknown>): Organisation {
  return {
    id: row.id as string,
    name: row.name as string,
    type: row.type as Organisation['type'],
    address: row.address as string | undefined,
    latitude: row.latitude as number | undefined,
    longitude: row.longitude as number | undefined,
    capacity: Number(row.capacity),
    verified: Boolean(row.verified),
    createdAt: row.created_at as string,
  };
}

// ─── Repository ───────────────────────────────────────────────────────────────

export class SupabaseDonationRepository implements DonationRepository {
  private readonly supabase: SupabaseClient;

  constructor(supabase: SupabaseClient) {
    this.supabase = supabase;
  }


  async getDonations(filter?: ListingFilter): Promise<FoodListing[]> {
    let query = this.supabase.from('food_listings').select('*').order('created_at', { ascending: false });

    if (filter?.status) {
      const statuses = Array.isArray(filter.status) ? filter.status : [filter.status];
      query = query.in('status', statuses);
    }
    if (filter?.category) query = query.eq('category', filter.category);
    if (filter?.providerId) query = query.eq('provider_id', filter.providerId);
    if (filter?.minQuantity != null) query = query.gte('quantity', filter.minQuantity);
    if (filter?.maxQuantity != null) query = query.lte('quantity', filter.maxQuantity);

    const { data, error } = await query;
    if (error) throw new Error(`Failed to load donations: ${error.message}`);
    return (data ?? []).map(mapRowToListing);
  }

  async getDonationById(id: string): Promise<FoodListing | null> {
    const { data, error } = await this.supabase
      .from('food_listings')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(`Failed to load donation: ${error.message}`);
    return data ? mapRowToListing(data as Record<string, unknown>) : null;
  }

  async createDonation(providerId: string, input: CreateDonationInput): Promise<FoodListing> {
    const { data, error } = await this.supabase
      .from('food_listings')
      .insert({
        provider_id: providerId,
        food_name: input.foodName,
        category: input.category,
        quantity: input.quantity,
        unit: input.unit,
        prepared_at: input.preparedAt,
        pickup_deadline: input.pickupDeadline,
        storage_type: input.storageType,
        latitude: input.latitude,
        longitude: input.longitude,
        address: input.address,
        status: 'AVAILABLE',
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create donation: ${error.message}`);
    return mapRowToListing(data as Record<string, unknown>);
  }

  async updateDonation(id: string, _providerId: string, input: UpdateDonationInput): Promise<FoodListing> {
    // RLS enforces that only the owner can update; providerId is here for interface compatibility
    const updatePayload: Record<string, unknown> = {};
    if (input.foodName !== undefined) updatePayload.food_name = input.foodName;
    if (input.category !== undefined) updatePayload.category = input.category;
    if (input.quantity !== undefined) updatePayload.quantity = input.quantity;
    if (input.unit !== undefined) updatePayload.unit = input.unit;
    if (input.preparedAt !== undefined) updatePayload.prepared_at = input.preparedAt;
    if (input.pickupDeadline !== undefined) updatePayload.pickup_deadline = input.pickupDeadline;
    if (input.storageType !== undefined) updatePayload.storage_type = input.storageType;
    if (input.latitude !== undefined) updatePayload.latitude = input.latitude;
    if (input.longitude !== undefined) updatePayload.longitude = input.longitude;
    if (input.address !== undefined) updatePayload.address = input.address;
    updatePayload.updated_at = new Date().toISOString();

    const { data, error } = await this.supabase
      .from('food_listings')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`Failed to update donation: ${error.message}`);
    return mapRowToListing(data as Record<string, unknown>);
  }

  async cancelDonation(id: string, _providerId: string): Promise<FoodListing> {
    // Fetch current status first to validate transition
    const current = await this.getDonationById(id);
    if (!current) throw new Error('Listing not found');
    if (!isValidTransition(current.status, 'CANCELLED')) {
      throw new Error(`Cannot cancel a listing with status: ${current.status}`);
    }

    const { data, error } = await this.supabase
      .from('food_listings')
      .update({ status: 'CANCELLED', updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`Failed to cancel donation: ${error.message}`);
    return mapRowToListing(data as Record<string, unknown>);
  }

  async acceptDonation(listingId: string, recipientOrganisationId: string): Promise<FoodListing> {
    const current = await this.getDonationById(listingId);
    if (!current) throw new Error('Listing not found');
    if (!isValidTransition(current.status, 'ACCEPTED')) {
      throw new Error('Only AVAILABLE donations can be accepted');
    }

    // Update listing status
    const { data, error } = await this.supabase
      .from('food_listings')
      .update({ status: 'ACCEPTED', updated_at: new Date().toISOString() })
      .eq('id', listingId)
      .select()
      .single();

    if (error) throw new Error(`Failed to accept donation: ${error.message}`);

    // Record the match in donation_matches table
    await this.supabase.from('donation_matches').insert({
      food_listing_id: listingId,
      recipient_organization_id: recipientOrganisationId,
      match_score: 0, // Score stored when match is computed; here we record the acceptance
    });

    return mapRowToListing(data as Record<string, unknown>);
  }

  async getOrganisations(): Promise<Organisation[]> {
    const { data, error } = await this.supabase
      .from('organizations')
      .select('*')
      .order('name');

    if (error) throw new Error(`Failed to load organisations: ${error.message}`);
    return (data ?? []).map(mapRowToOrganisation);
  }

  async getOrganisationById(id: string): Promise<Organisation | null> {
    const { data, error } = await this.supabase
      .from('organizations')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(`Failed to load organisation: ${error.message}`);
    return data ? mapRowToOrganisation(data as Record<string, unknown>) : null;
  }
}
