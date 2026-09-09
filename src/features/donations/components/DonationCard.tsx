import { Clock, MapPin, Package, Calendar, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FoodListing } from '../types/donation';
import { StatusBadge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { formatTime, formatDate, formatTimeRemaining } from '../../../lib/utils';

interface DonationCardProps {
  listing: FoodListing;
  /** Show action buttons (edit/cancel) — for provider view */
  showActions?: boolean;
  onCancel?: (id: string) => void;
}

const categoryLabels: Record<string, string> = {
  COOKED_MEAL:    'Cooked Meal',
  BAKED_GOODS:    'Baked Goods',
  RAW_PRODUCE:    'Raw Produce',
  DAIRY:          'Dairy',
  PACKAGED_FOOD:  'Packaged Food',
  BEVERAGES:      'Beverages',
  MIXED:          'Mixed',
  OTHER:          'Other',
};

export function DonationCard({ listing, showActions = false, onCancel }: DonationCardProps) {
  const isExpiredOrCancelled = listing.status === 'EXPIRED' || listing.status === 'CANCELLED';
  const timeRemaining = formatTimeRemaining(listing.pickupDeadline);
  const isUrgent = !isExpiredOrCancelled && timeRemaining !== 'Expired' &&
    (timeRemaining.includes('min') || (timeRemaining.includes('h') && parseInt(timeRemaining) <= 3));

  return (
    <Card className={isExpiredOrCancelled ? 'opacity-60' : ''}>
      <div className="flex items-start justify-between gap-4">
        {/* Main info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <h3 className="text-base font-semibold text-gray-100 truncate">{listing.foodName}</h3>
            <StatusBadge status={listing.status} />
          </div>

          <p className="text-xs text-gray-500 mb-3">
            {categoryLabels[listing.category] ?? listing.category}
            {listing.providerOrganisation && ` · ${listing.providerOrganisation}`}
          </p>

          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-gray-400">
            <div className="flex items-center gap-1.5">
              <Package className="size-3.5 text-gray-600 shrink-0" />
              <span className="font-medium text-gray-300">{listing.quantity} {listing.unit.toLowerCase()}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Calendar className="size-3.5 text-gray-600 shrink-0" />
              <span>Prepared {formatTime(listing.preparedAt)}</span>
            </div>

            <div className={`flex items-center gap-1.5 ${isUrgent ? 'text-amber-400' : ''}`}>
              <Clock className={`size-3.5 shrink-0 ${isUrgent ? 'text-amber-400' : 'text-gray-600'}`} />
              <span>
                {isExpiredOrCancelled
                  ? `Deadline: ${formatDate(listing.pickupDeadline)}`
                  : timeRemaining}
              </span>
            </div>

            {listing.address && (
              <div className="flex items-center gap-1.5">
                <MapPin className="size-3.5 text-gray-600 shrink-0" />
                <span className="truncate">{listing.address}</span>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col items-end gap-2 shrink-0">
          <Link
            to={`/donation/${listing.id}`}
            className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 font-medium transition-colors"
          >
            View <ChevronRight className="size-3.5" />
          </Link>

          {showActions && listing.status === 'AVAILABLE' && (
            <>
              <Link
                to={`/provider/edit/${listing.id}`}
                className="text-xs text-gray-400 hover:text-gray-200 transition-colors"
              >
                Edit
              </Link>
              <button
                onClick={() => onCancel?.(listing.id)}
                className="text-xs text-red-400 hover:text-red-300 transition-colors"
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </div>
    </Card>
  );
}
