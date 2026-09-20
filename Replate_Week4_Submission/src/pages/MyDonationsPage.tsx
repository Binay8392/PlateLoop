import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, RefreshCw, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDonations } from '../features/donations/hooks/useDonations';
import { DonationCard } from '../features/donations/components/DonationCard';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { Input } from '../components/ui/Input';
import type { FoodListing } from '../features/donations/types/donation';

export function MyDonationsPage() {
  const { user } = useAuth();
  const { donations, isLoading, error, refreshDonations, cancelDonation } = useDonations({
    providerId: user?.id,
  });

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredDonations = useMemo(() => {
    return donations.filter((item: FoodListing) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.foodName.toLowerCase().includes(q) ||
          (item.address && item.address.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [donations, statusFilter, categoryFilter, searchQuery]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">My Food Listings</h1>
          <p className="text-sm text-gray-400 mt-1">
            Manage your posted surplus food donations and launch automated NGO matching.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={refreshDonations}
            disabled={isLoading}
          >
            <RefreshCw className={`w-4 h-4 mr-1.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Link to="/donations/new">
            <Button variant="primary">
              <PlusCircle className="w-4 h-4 mr-2" />
              Post New Donation
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-gray-900 border border-gray-800 p-4 rounded-xl">
        <Input
          placeholder="Search by food name, address..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: 'ALL', label: 'All Statuses' },
            { value: 'AVAILABLE', label: 'Available' },
            { value: 'ACCEPTED', label: 'Accepted' },
            { value: 'PICKUP_ASSIGNED', label: 'Pickup Assigned' },
            { value: 'COLLECTED', label: 'Collected' },
            { value: 'DELIVERED', label: 'Delivered' },
            { value: 'EXPIRED', label: 'Expired' },
            { value: 'CANCELLED', label: 'Cancelled' },
          ]}
        />
        <Select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          options={[
            { value: 'ALL', label: 'All Categories' },
            { value: 'COOKED_MEAL', label: 'Cooked Meals' },
            { value: 'BAKED_GOODS', label: 'Baked Goods' },
            { value: 'PACKAGED_FOOD', label: 'Packaged Food' },
            { value: 'RAW_PRODUCE', label: 'Raw Produce' },
            { value: 'DAIRY', label: 'Dairy' },
            { value: 'BEVERAGES', label: 'Beverages' },
          ]}
        />
      </div>

      {/* Error state */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* Listings Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-xl bg-gray-900 animate-pulse border border-gray-800" />
          ))}
        </div>
      ) : filteredDonations.length === 0 ? (
        <div className="text-center py-16 bg-gray-900/50 border border-gray-800 rounded-xl">
          <p className="text-gray-400 text-sm">No donations match your search/filter criteria.</p>
          <Link to="/donations/new" className="inline-block mt-4">
            <Button variant="secondary" size="sm">
              Create First Listing
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDonations.map((listing: FoodListing) => (
            <DonationCard
              key={listing.id}
              listing={listing}
              showActions
              onCancel={(id) => cancelDonation(id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
