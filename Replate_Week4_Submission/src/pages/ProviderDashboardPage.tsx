import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Package, CheckCircle, TrendingUp, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DonationService } from '../features/donations/services/donationService';
import { DonationList } from '../features/donations/components/DonationList';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import type { FoodListing } from '../features/donations/types/donation';

interface Metrics {
  active: number;
  totalMeals: number;
  accepted: number;
  completed: number;
}

function MetricCard({ label, value, icon }: { label: string; value: number | string; icon: React.ReactNode }) {
  return (
    <Card className="flex items-center gap-4">
      <div className="size-11 rounded-xl bg-emerald-900/30 border border-emerald-800/50 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-100">{value}</p>
        <p className="text-xs text-gray-500">{label}</p>
      </div>
    </Card>
  );
}

export function ProviderDashboardPage() {
  const { user, repository } = useAuth();
  const service = new DonationService(repository);

  const [listings, setListings] = useState<FoodListing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [metrics, setMetrics]     = useState<Metrics>({ active: 0, totalMeals: 0, accepted: 0, completed: 0 });

  useEffect(() => {
    if (!user) return;
    setIsLoading(true);
    service
      .getMyDonations(user.id)
      .then((data) => {
        setListings(data.slice(0, 5)); // show 5 most recent on dashboard
        setMetrics({
          active:     data.filter((l) => l.status === 'AVAILABLE').length,
          totalMeals: data.reduce((sum, l) => sum + l.quantity, 0),
          accepted:   data.filter((l) => l.status === 'ACCEPTED').length,
          completed:  data.filter((l) => l.status === 'DELIVERED').length,
        });
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load'))
      .finally(() => setIsLoading(false));
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Provider Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Welcome back, {user?.name ?? 'Provider'} 👋
          </p>
        </div>
        <Link to="/provider/create">
          <Button size="md">
            <PlusCircle className="size-4" />
            Create Donation
          </Button>
        </Link>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Active Donations"  value={metrics.active}     icon={<Clock       className="size-5 text-emerald-400" />} />
        <MetricCard label="Total Meals Listed" value={metrics.totalMeals} icon={<Package     className="size-5 text-emerald-400" />} />
        <MetricCard label="Accepted"           value={metrics.accepted}   icon={<CheckCircle className="size-5 text-emerald-400" />} />
        <MetricCard label="Completed"          value={metrics.completed}  icon={<TrendingUp  className="size-5 text-emerald-400" />} />
      </div>

      {/* Recent listings */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-200">Recent Donations</h2>
          <Link to="/provider/my" className="text-xs text-emerald-400 hover:text-emerald-300 font-medium">
            View all →
          </Link>
        </div>
        <DonationList
          listings={listings}
          isLoading={isLoading}
          error={error}
          emptyMessage="You haven't created any donations yet. Click 'Create Donation' to get started."
          showActions={false}
        />
      </div>
    </div>
  );
}
