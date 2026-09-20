import { AlertCircle, Inbox } from 'lucide-react';
import type { FoodListing } from '../types/donation';
import { DonationCard } from './DonationCard';

interface DonationListProps {
  listings: FoodListing[];
  isLoading: boolean;
  error: string | null;
  emptyMessage?: string;
  showActions?: boolean;
  onCancel?: (id: string) => void;
}

export function DonationList({
  listings,
  isLoading,
  error,
  emptyMessage = 'No donations found.',
  showActions = false,
  onCancel,
}: DonationListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-gray-900 border border-gray-800 rounded-xl p-5 animate-pulse">
            <div className="h-4 bg-gray-800 rounded w-1/3 mb-3" />
            <div className="h-3 bg-gray-800 rounded w-1/4 mb-4" />
            <div className="grid grid-cols-2 gap-2">
              <div className="h-3 bg-gray-800 rounded" />
              <div className="h-3 bg-gray-800 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-start gap-3 p-4 rounded-xl bg-red-900/20 border border-red-800 text-red-300 text-sm">
        <AlertCircle className="size-4 shrink-0 mt-0.5" />
        <span>{error}</span>
      </div>
    );
  }

  if (listings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Inbox className="size-12 text-gray-700 mb-4" />
        <p className="text-gray-400 text-sm font-medium">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {listings.map((listing) => (
        <DonationCard
          key={listing.id}
          listing={listing}
          showActions={showActions}
          onCancel={onCancel}
        />
      ))}
    </div>
  );
}
