import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  MapPin,
  Sparkles,
  Thermometer,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDonations } from '../features/donations/hooks/useDonations';
import { StatusBadge } from '../components/ui/Badge';

import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useToast } from '../components/ui/Toast';
import type { FoodListing, DonationStatus } from '../features/donations/types/donation';
import { getTimeRemainingDetails, formatQuantity, formatDate } from '../lib/utils';

export function DonationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { repository, user } = useAuth();
  const { addToast, ToastContainer } = useToast();

  const [listing, setListing] = useState<FoodListing | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<boolean>(false);

  const { cancelDonation, acceptDonation, updateDonation } = useDonations();

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    repository
      .getDonationById(id)
      .then((data) => {
        if (!data) setError('Donation listing not found.');
        else setListing(data);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to fetch details'))
      .finally(() => setIsLoading(false));
  }, [id, repository]);

  const handleStatusChange = async (newStatus: DonationStatus) => {
    if (!listing || !user) return;
    setUpdatingStatus(true);
    try {
      let updated: FoodListing;
      if (newStatus === 'CANCELLED') {
        await cancelDonation(listing.id);
        updated = { ...listing, status: 'CANCELLED' };
      } else if (newStatus === 'ACCEPTED') {
        updated = await acceptDonation(listing.id, 'org-hope-kitchen');
      } else {
        updated = await updateDonation(listing.id, {});
      }
      setListing(updated);
      addToast(`Status updated to ${newStatus}`, 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update status';
      addToast(msg, 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };


  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto py-12 text-center">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-400 text-sm">Loading donation details...</p>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="max-w-4xl mx-auto py-12 text-center">
        <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-gray-200">Listing Not Found</h2>
        <p className="text-gray-400 text-sm mt-1">{error || 'The requested listing does not exist.'}</p>
        <Button variant="secondary" size="sm" className="mt-4" onClick={() => navigate(-1)}>
          Go Back
        </Button>
      </div>
    );
  }

  const { isUrgent, text: timeText } = getTimeRemainingDetails(listing.pickupDeadline);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <ToastContainer />

      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center text-sm text-gray-400 hover:text-gray-200 transition"
      >
        <ArrowLeft className="w-4 h-4 mr-1.5" /> Back
      </button>

      {/* Main Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gray-900 border border-gray-800 p-6 rounded-2xl">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <StatusBadge status={listing.status} />
            <span className="text-xs bg-gray-800 text-gray-400 px-2.5 py-1 rounded-full font-mono">
              Category: {listing.category.replace('_', ' ')}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-gray-100">{listing.foodName}</h1>
          <p className="text-gray-400 text-sm mt-1">
            Posted by: <span className="text-emerald-400">{listing.providerName || listing.providerOrganisation || 'Donor'}</span>
          </p>
        </div>

        {/* Action button */}
        <div className="flex items-center gap-3 shrink-0">
          <Link to={`/donations/${listing.id}/matches`}>
            <Button variant="primary">
              <Sparkles className="w-4 h-4 mr-2" />
              Find Best NGO Matches
            </Button>
          </Link>
        </div>
      </div>

      {/* Grid details */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Food Specs */}
        <div className="md:col-span-2 space-y-6">
          <Card padding="lg">
            <h3 className="text-base font-semibold text-gray-200 mb-4 border-b border-gray-800 pb-2">
              Food Specification & Safety Parameters
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-400 block text-xs">Quantity</span>
                <span className="font-semibold text-gray-200 text-base">
                  {formatQuantity(listing.quantity, listing.unit)}
                </span>
              </div>

              <div>
                <span className="text-gray-400 block text-xs">Storage Requirement</span>
                <span className="font-medium text-blue-400 flex items-center gap-1 mt-0.5">
                  <Thermometer className="w-3.5 h-3.5" />
                  {listing.storageType}
                </span>
              </div>

              <div>
                <span className="text-gray-400 block text-xs">Prepared At</span>
                <span className="text-gray-300 font-mono text-xs">{formatDate(listing.preparedAt)}</span>
              </div>

              <div>
                <span className="text-gray-400 block text-xs">Pickup Deadline</span>
                <span className="text-gray-300 font-mono text-xs">{formatDate(listing.pickupDeadline)}</span>
              </div>
            </div>
          </Card>

          {/* Location Card */}
          <Card padding="lg">
            <h3 className="text-base font-semibold text-gray-200 mb-4 border-b border-gray-800 pb-2">
              Pickup Location
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5 text-gray-300">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium text-gray-200">{listing.address || 'Address provided upon confirmation'}</div>
                  {listing.latitude != null && listing.longitude != null && (
                    <div className="text-[11px] text-gray-400 font-mono mt-0.5">
                      Lat: {listing.latitude}, Lng: {listing.longitude}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Status Timeline & Status Transitions */}
        <div className="space-y-6">
          <Card padding="lg">
            <h3 className="text-base font-semibold text-gray-200 mb-4 border-b border-gray-800 pb-2">
              Expiration Clock
            </h3>
            <div className="flex items-center gap-3">
              <Clock className={`w-6 h-6 ${isUrgent ? 'text-red-400 animate-pulse' : 'text-amber-400'}`} />
              <div>
                <div className={`text-lg font-bold ${isUrgent ? 'text-red-400' : 'text-amber-400'}`}>
                  {timeText}
                </div>
                <div className="text-xs text-gray-400 font-mono">
                  Expires: {formatDate(listing.pickupDeadline)}
                </div>
              </div>
            </div>
          </Card>

          {/* Status Update Controls */}
          <Card padding="lg">
            <h3 className="text-base font-semibold text-gray-200 mb-3 border-b border-gray-800 pb-2">
              Donation Lifecycle State
            </h3>
            <p className="text-xs text-gray-400 mb-4">
              Advance listing state safely using verified status transition rules:
            </p>

            <div className="space-y-2">
              {listing.status === 'AVAILABLE' && (
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full justify-start"
                  disabled={updatingStatus}
                  onClick={() => handleStatusChange('ACCEPTED')}
                >
                  <CheckCircle className="w-4 h-4 mr-2" /> Accept Donation (NGO)
                </Button>
              )}

              {['AVAILABLE', 'ACCEPTED'].includes(listing.status) && (
                <Button
                  variant="danger"
                  size="sm"
                  className="w-full justify-start mt-2"
                  disabled={updatingStatus}
                  onClick={() => handleStatusChange('CANCELLED')}
                >
                  Cancel Donation
                </Button>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
