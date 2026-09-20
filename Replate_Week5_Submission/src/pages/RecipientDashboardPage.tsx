import { useState, useMemo } from 'react';
import { RefreshCw, Building2, Package, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { useDonations } from '../features/donations/hooks/useDonations';
import { DonationCard } from '../features/donations/components/DonationCard';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Select } from '../components/ui/Select';
import { Input } from '../components/ui/Input';
import type { FoodListing } from '../features/donations/types/donation';

export function RecipientDashboardPage() {
  const { donations, isLoading, error, refreshDonations } = useDonations({});

  const [tab, setTab] = useState<'AVAILABLE' | 'MY_CLAIMS'>('AVAILABLE');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const activeDonations = useMemo(() => {
    return donations.filter((item: FoodListing) => {
      if (tab === 'AVAILABLE') {
        if (item.status !== 'AVAILABLE') return false;
      } else {
        if (item.status !== 'ACCEPTED') return false;
      }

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
  }, [donations, tab, categoryFilter, searchQuery]);

  const claimedCount = donations.filter((item: FoodListing) => item.status === 'ACCEPTED').length;
  const availableCount = donations.filter((item: FoodListing) => item.status === 'AVAILABLE').length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* NGO Header & Overview Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-emerald-400" />
            <h1 className="text-2xl font-bold text-gray-100">NGO Recipient Portal</h1>
          </div>
          <p className="text-sm text-gray-400 mt-1">
            Discover nearby surplus food listings and accept them for community distribution.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={refreshDonations} disabled={isLoading}>
          <RefreshCw className={`w-4 h-4 mr-1.5 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card padding="md">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-400">Available Surplus Meals</div>
              <div className="text-2xl font-bold text-emerald-400 mt-1">{availableCount}</div>
            </div>
            <Package className="w-8 h-8 text-emerald-400/30" />
          </div>
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-400">Our Accepted Donations</div>
              <div className="text-2xl font-bold text-amber-400 mt-1">{claimedCount}</div>
            </div>
            <CheckCircle className="w-8 h-8 text-amber-400/30" />
          </div>
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-400">Default Operating Window</div>
              <div className="text-base font-semibold text-gray-200 mt-1 font-mono">08:00 - 20:00</div>
            </div>
            <Clock className="w-8 h-8 text-blue-400/30" />
          </div>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-4 border-b border-gray-800 pb-2">
        <button
          onClick={() => setTab('AVAILABLE')}
          className={`text-sm font-semibold pb-2 border-b-2 transition ${
            tab === 'AVAILABLE'
              ? 'border-emerald-400 text-emerald-400'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          Available Donations ({availableCount})
        </button>
        <button
          onClick={() => setTab('MY_CLAIMS')}
          className={`text-sm font-semibold pb-2 border-b-2 transition ${
            tab === 'MY_CLAIMS'
              ? 'border-emerald-400 text-emerald-400'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          My Accepted Donations ({claimedCount})
        </button>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-900 border border-gray-800 p-4 rounded-xl">
        <Input
          placeholder="Filter by food item, address..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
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
      ) : activeDonations.length === 0 ? (
        <div className="text-center py-16 bg-gray-900/50 border border-gray-800 rounded-xl">
          <p className="text-gray-400 text-sm">No donations match your filter criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeDonations.map((listing: FoodListing) => (
            <DonationCard key={listing.id} listing={listing} showActions={false} />
          ))}
        </div>
      )}
    </div>
  );
}
