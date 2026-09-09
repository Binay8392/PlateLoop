import type { DonationStatus } from '../../features/donations/types/donation';
import { cn } from '../../lib/utils';

const statusConfig: Record<DonationStatus, { label: string; className: string; dot: string }> = {
  AVAILABLE:       { label: 'Available',        className: 'badge-available',  dot: 'bg-emerald-400' },
  ACCEPTED:        { label: 'Accepted',          className: 'badge-accepted',   dot: 'bg-blue-400' },
  PICKUP_ASSIGNED: { label: 'Pickup Assigned',   className: 'badge-pickup',     dot: 'bg-amber-400' },
  COLLECTED:       { label: 'Collected',         className: 'badge-collected',  dot: 'bg-violet-400' },
  DELIVERED:       { label: 'Delivered',         className: 'badge-delivered',  dot: 'bg-teal-400' },
  EXPIRED:         { label: 'Expired',           className: 'badge-expired',    dot: 'bg-gray-400' },
  CANCELLED:       { label: 'Cancelled',         className: 'badge-cancelled',  dot: 'bg-red-400' },
};

interface StatusBadgeProps {
  status: DonationStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status];
  return (
    <span className={cn(config.className, className)}>
      <span className={cn('size-1.5 rounded-full inline-block', config.dot)} />
      {config.label}
    </span>
  );
}
