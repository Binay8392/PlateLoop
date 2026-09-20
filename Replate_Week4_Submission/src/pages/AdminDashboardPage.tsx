import { useState } from 'react';
import { ShieldCheck, Database, RefreshCw, Building2, Utensils } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDonations } from '../features/donations/hooks/useDonations';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/Badge';
import { useToast } from '../components/ui/Toast';
import { DEMO_ORGANISATIONS } from '../lib/mockData';
import { MockDonationRepository } from '../repositories/mockDonationRepository';
import type { FoodListing } from '../features/donations/types/donation';

export function AdminDashboardPage() {
  const { repository, isDemo } = useAuth();
  const { donations, isLoading, refreshDonations } = useDonations({});
  const { addToast, ToastContainer } = useToast();

  const [resetting, setResetting] = useState<boolean>(false);

  const totalQuantity = donations.reduce((sum: number, item: FoodListing) => sum + item.quantity, 0);
  const completedCount = donations.filter((item: FoodListing) => item.status === 'DELIVERED').length;
  const activeCount = donations.filter((item: FoodListing) => item.status === 'AVAILABLE' || item.status === 'ACCEPTED').length;

  const handleResetMockData = () => {
    if (!isDemo) {
      addToast('Mock data reset is only available in Mock Repository mode.', 'error');
      return;
    }
    setResetting(true);
    if (repository instanceof MockDonationRepository) {
      repository.resetMockData();
      refreshDonations();
      addToast('Mock repository data reset to initial seed state!', 'success');
    }
    setResetting(false);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <ToastContainer />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-purple-400" />
            <h1 className="text-2xl font-bold text-gray-100">Platform Admin Overview</h1>
          </div>
          <p className="text-sm text-gray-400 mt-1">
            System metrics, matching engine parameters, active listings, and recipient directory audit.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={refreshDonations} disabled={isLoading}>
            <RefreshCw className={`w-4 h-4 mr-1.5 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
          </Button>

          {isDemo && (
            <Button variant="secondary" size="sm" onClick={handleResetMockData} disabled={resetting}>
              <Database className="w-4 h-4 mr-1.5 text-amber-400" /> Reset Seed Data
            </Button>
          )}
        </div>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card padding="md">
          <div className="text-xs text-gray-400">Total Food Listings</div>
          <div className="text-2xl font-bold text-gray-100 mt-1">{donations.length}</div>
        </Card>

        <Card padding="md">
          <div className="text-xs text-gray-400">Total Units Donated</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{totalQuantity.toLocaleString()}</div>
        </Card>

        <Card padding="md">
          <div className="text-xs text-gray-400">Active Available / Accepted</div>
          <div className="text-2xl font-bold text-amber-400 mt-1">{activeCount}</div>
        </Card>

        <Card padding="md">
          <div className="text-xs text-gray-400">Completed Pickups</div>
          <div className="text-2xl font-bold text-blue-400 mt-1">{completedCount}</div>
        </Card>
      </div>

      {/* Recipient NGO Directory Table */}
      <Card padding="lg">
        <h3 className="text-base font-bold text-gray-200 mb-4 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-emerald-400" /> Registered Organizations ({DEMO_ORGANISATIONS.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-gray-950 text-xs text-gray-400 uppercase tracking-wider border-b border-gray-800">
              <tr>
                <th className="py-3 px-4">Organization Name</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Address</th>
                <th className="py-3 px-4">Capacity</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {DEMO_ORGANISATIONS.map((org) => (
                <tr key={org.id} className="hover:bg-gray-900/40">
                  <td className="py-3 px-4 font-medium text-gray-100">{org.name}</td>
                  <td className="py-3 px-4 text-gray-400">{org.type}</td>
                  <td className="py-3 px-4 text-xs font-mono text-gray-400">{org.address || '—'}</td>
                  <td className="py-3 px-4 font-mono text-xs">{org.capacity} units</td>
                  <td className="py-3 px-4">
                    <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-medium">
                      {org.verified ? 'Verified' : 'Pending'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* System Audit Listing Table */}
      <Card padding="lg">
        <h3 className="text-base font-bold text-gray-200 mb-4 flex items-center gap-2">
          <Utensils className="w-4 h-4 text-amber-400" /> Platform Food Listings Audit Log
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-gray-950 text-xs text-gray-400 uppercase tracking-wider border-b border-gray-800">
              <tr>
                <th className="py-3 px-4">Food Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Quantity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Provider ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {donations.map((item: FoodListing) => (
                <tr key={item.id} className="hover:bg-gray-900/40">
                  <td className="py-3 px-4 font-medium text-gray-100">{item.foodName}</td>
                  <td className="py-3 px-4 text-xs font-mono text-gray-400">{item.category}</td>
                  <td className="py-3 px-4 font-mono text-xs">{item.quantity} {item.unit}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="py-3 px-4 text-xs font-mono text-gray-400">
                    {item.providerId}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
