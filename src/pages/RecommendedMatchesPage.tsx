import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowLeft,
  CheckCircle,
  AlertTriangle,
  MapPin,
  Users,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DonationService } from '../features/donations/services/donationService';
import { matchingEngine } from '../features/matching/matchingEngine';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/Badge';
import { useToast } from '../components/ui/Toast';
import type { FoodListing } from '../features/donations/types/donation';
import type { RankedMatch, FoodListingForMatching, RecipientOrganization } from '../features/matching/types';
import { DEMO_ORGANISATIONS } from '../lib/mockData';

export function RecommendedMatchesPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { repository } = useAuth();
  const { addToast, ToastContainer } = useToast();

  const [listing, setListing] = useState<FoodListing | null>(null);
  const [matches, setMatches] = useState<RankedMatch[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [claimingOrgId, setClaimingOrgId] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const service = new DonationService(repository);
    setIsLoading(true);

    service
      .getDonationById(id)
      .then((data) => {
        if (!data) {
          setError('Donation listing not found.');
          return;
        }
        setListing(data);

        // Convert domain FoodListing to FoodListingForMatching
        const matchingInput: FoodListingForMatching = {
          id: data.id,
          foodName: data.foodName,
          category: data.category,
          quantity: data.quantity,
          unit: data.unit,
          preparedAt: new Date(data.preparedAt),
          pickupDeadline: new Date(data.pickupDeadline),
          storageType: data.storageType,
          latitude: data.latitude,
          longitude: data.longitude,
        };

        // Convert demo recipients to RecipientOrganization[]
        const candidateRecipients: RecipientOrganization[] = DEMO_ORGANISATIONS
          .filter((org) => ['SHELTER', 'NGO', 'FOOD_BANK'].includes(org.type))
          .map((org) => ({
            id: org.id,
            name: org.name,
            type: org.type,
            latitude: org.latitude,
            longitude: org.longitude,
            capacity: org.capacity,
            verified: org.verified,
          }));

        // Run pure matching engine orchestrator
        const result = matchingEngine.rankRecipients(matchingInput, candidateRecipients);
        setMatches(result);
      })
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, [id, repository]);

  const handleAcceptDonation = async (orgId: string, orgName: string) => {
    if (!listing) return;
    setClaimingOrgId(orgId);
    const service = new DonationService(repository);
    try {
      const updated = await service.acceptDonation(listing.id, orgId);
      setListing(updated);
      addToast(`Listing successfully assigned to ${orgName}!`, 'success');
    } catch (err: any) {
      addToast(err.message || 'Failed to accept donation', 'error');
    } fontally: {
      setClaimingOrgId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto py-16 text-center">
        <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-200">Executing Smart Matching Algorithm...</h3>
        <p className="text-sm text-gray-400 mt-1">
          Evaluating Haversine distances, capacity ratios, perishability urgency, and dietary compatibility across recipient NGOs.
        </p>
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

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <ToastContainer />

      {/* Navigation & Header */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center text-sm text-gray-400 hover:text-gray-200 transition"
      >
        <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Details
      </button>

      {/* Target Listing Summary Header */}
      <div className="bg-gradient-to-r from-emerald-950/40 via-gray-900 to-gray-900 border border-emerald-500/20 p-6 rounded-2xl">
        <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-2">
          <Sparkles className="w-4 h-4" /> Smart Matching Engine
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">{listing.foodName}</h1>
            <p className="text-gray-400 text-sm mt-1">
              Quantity: <span className="text-emerald-400 font-semibold">{listing.quantity} {listing.unit}</span> • Storage: <span className="text-amber-400 font-medium">{listing.storageType}</span>
            </p>
          </div>
          <StatusBadge status={listing.status} />
        </div>
      </div>

      {/* Matches Overview Banner */}
      <div className="flex items-center justify-between bg-gray-900 border border-gray-800 p-4 rounded-xl text-sm">
        <div className="text-gray-300">
          Evaluated <span className="font-bold text-emerald-400">{matches.length}</span> recipient NGOs using weighted multi-criteria scoring algorithm.
        </div>
        <div className="text-xs text-gray-400 font-mono">
          Weights: Distance (30%) • Capacity (25%) • Urgency (20%) • Compatibility (15%) • Availability (10%)
        </div>
      </div>

      {/* Matches List */}
      <div className="space-y-4">
        {matches.map((match, index) => {
          const isAssigned = listing.status === 'ACCEPTED';
          const scorePercent = Math.round(match.matchScore);

          return (
            <Card
              key={match.recipient.id}
              padding="lg"
              className={`transition border ${
                index === 0
                  ? 'border-emerald-500/40 bg-emerald-950/10'
                  : 'border-gray-800 hover:border-gray-700'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                {/* NGO Info */}
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-gray-800 text-gray-300 text-xs font-bold flex items-center justify-center border border-gray-700">
                      #{index + 1}
                    </span>
                    <h3 className="text-lg font-bold text-gray-100 flex items-center gap-2">
                      {match.recipient.name}
                      {index === 0 && (
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold">
                          Top Match
                        </span>
                      )}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-gray-400 pt-1">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                      {match.distanceKm.toFixed(1)} km away
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-blue-400" />
                      Capacity: {match.recipient.capacity} units
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      Type: {match.recipient.type}
                    </span>
                  </div>
                </div>

                {/* Match Score Breakdown */}
                <div className="w-full lg:w-72 bg-gray-950/60 p-4 rounded-xl border border-gray-800/80 space-y-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-gray-300">Match Confidence</span>
                    <span className="text-lg font-extrabold text-emerald-400">{scorePercent}%</span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden mb-3">
                    <div
                      className={`h-full transition-all duration-500 ${
                        scorePercent >= 80
                          ? 'bg-emerald-400'
                          : scorePercent >= 60
                          ? 'bg-amber-400'
                          : 'bg-red-400'
                      }`}
                      style={{ width: `${scorePercent}%` }}
                    />
                  </div>

                  {/* Breakdown details */}
                  <div className="space-y-1 text-[11px] text-gray-400">
                    <div className="flex justify-between">
                      <span>Proximity (Distance)</span>
                      <span className="font-mono text-gray-300">{match.scores.distanceScore}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Capacity Fit</span>
                      <span className="font-mono text-gray-300">{match.scores.capacityScore}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Perishability Urgency</span>
                      <span className="font-mono text-gray-300">{match.scores.urgencyScore}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Dietary Compatibility</span>
                      <span className="font-mono text-gray-300">{match.scores.compatibilityScore}%</span>
                    </div>
                  </div>
                </div>

                {/* Claim / Assign Button */}
                <div className="shrink-0 flex flex-col justify-center">
                  {isAssigned ? (
                    <span className="flex items-center gap-1.5 text-xs bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-3 py-2 rounded-lg font-medium">
                      <CheckCircle className="w-4 h-4" /> Assigned to NGO
                    </span>
                  ) : (
                    <Button
                      variant={index === 0 ? 'primary' : 'secondary'}
                      size="sm"
                      disabled={claimingOrgId === match.recipient.id || listing.status === 'CANCELLED'}
                      onClick={() => handleAcceptDonation(match.recipient.id, match.recipient.name)}
                    >
                      {claimingOrgId === match.recipient.id ? 'Assigning...' : 'Assign & Notify NGO'}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
