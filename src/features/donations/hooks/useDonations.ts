/**
 * useDonations.ts — React hook for donation data fetching and mutations
 *
 * This hook is the single connection point between the React component tree
 * and the DonationService. Components that need donations data use this hook;
 * they never call the service or repository directly.
 *
 * Pattern: async state machine with loading/error/data states.
 */

import { useState, useEffect, useCallback, useMemo } from "react";
import { useAuth } from "../../../context/useAuth";
import { DonationService } from "../services/donationService";
import type {
  FoodListing,
  ListingFilter,
  UpdateDonationInput,
} from "../types/donation";
import type { DonationFormData } from "../validation/donationSchema";
import type { RankedMatch } from "../../matching/types";

interface UseDonationsState {
  donations: FoodListing[];
  isLoading: boolean;
  error: string | null;
}

interface UseDonationsActions {
  refresh: () => void;
  refreshDonations: () => void;
  createDonation: (data: DonationFormData) => Promise<FoodListing>;
  updateDonation: (
    id: string,
    data: UpdateDonationInput,
  ) => Promise<FoodListing>;
  cancelDonation: (id: string) => Promise<void>;
  acceptDonation: (
    listingId: string,
    recipientOrgId: string,
  ) => Promise<FoodListing>;
  getMatches: (listing: FoodListing) => Promise<RankedMatch[]>;
}

export function useDonations(
  filter?: ListingFilter,
): UseDonationsState & UseDonationsActions {
  const { user, repository } = useAuth();
  const [donations, setDonations] = useState<FoodListing[]>([]);
  const [loaded, setLoaded] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Stable service reference memoized on repository
  const service = useMemo(() => new DonationService(repository), [repository]);

  // Stable filter string representation to prevent unnecessary effect triggers
  const filterKey = useMemo(() => JSON.stringify(filter ?? {}), [filter]);

  useEffect(() => {
    let cancelled = false;

    service
      .getDonations(JSON.parse(filterKey))
      .then((data) => {
        if (!cancelled) {
          setDonations(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled)
          setError(
            err instanceof Error ? err.message : "Failed to load donations",
          );
      })
      .finally(() => {
        if (!cancelled) setLoaded(filterKey + refreshTick);
      });

    return () => {
      cancelled = true;
    };
  }, [service, refreshTick, filterKey]);

  const refresh = useCallback(() => setRefreshTick((t) => t + 1), []);

  const createDonation = useCallback(
    async (data: DonationFormData): Promise<FoodListing> => {
      if (!user) throw new Error("You must be logged in to create a donation");
      const listing = await service.createDonation(user.id, data);
      refresh();
      return listing;
    },
    [service, user, refresh],
  );

  const updateDonation = useCallback(
    async (id: string, data: UpdateDonationInput): Promise<FoodListing> => {
      if (!user) throw new Error("You must be logged in");
      const listing = await service.updateDonation(id, user.id, data);
      refresh();
      return listing;
    },
    [service, user, refresh],
  );

  const cancelDonation = useCallback(
    async (id: string): Promise<void> => {
      if (!user) throw new Error("You must be logged in");
      await service.cancelDonation(id, user.id);
      refresh();
    },
    [service, user, refresh],
  );

  const acceptDonation = useCallback(
    async (listingId: string, recipientOrgId: string): Promise<FoodListing> => {
      if (!user) throw new Error("You must be logged in");
      const listing = await service.acceptDonation(listingId, recipientOrgId);
      refresh();
      return listing;
    },
    [service, user, refresh],
  );

  const getMatches = useCallback(
    async (listing: FoodListing): Promise<RankedMatch[]> => {
      return service.getMatchesForListing(listing);
    },
    [service],
  );

  return {
    donations,
    isLoading: loaded !== filterKey + refreshTick,
    error: loaded === filterKey + refreshTick ? error : null,
    refresh,
    refreshDonations: refresh,
    createDonation,
    updateDonation,
    cancelDonation,
    acceptDonation,
    getMatches,
  };
}
