import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import { DonationForm } from '../features/donations/components/DonationForm';
import { useAuth } from '../context/AuthContext';
import { DonationService } from '../features/donations/services/donationService';
import type { DonationFormData } from '../features/donations/validation/donationSchema';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

export function CreateDonationPage() {
  const { user, repository } = useAuth();
  const navigate = useNavigate();
  const service = new DonationService(repository);

  const [createdId, setCreatedId] = useState<string | null>(null);

  async function handleSubmit(data: DonationFormData) {
    if (!user) throw new Error('You must be logged in to create a donation');
    const listing = await service.createDonation(user.id, data);
    setCreatedId(listing.id);
  }

  // Success state
  if (createdId) {
    return (
      <div className="max-w-lg mx-auto">
        <Card className="text-center py-10 px-8">
          <CheckCircle className="size-14 text-emerald-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-100 mb-2">Donation Created!</h2>
          <p className="text-gray-400 text-sm mb-6">
            Your food listing has been saved and is now visible to recipient organisations.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button variant="primary" onClick={() => navigate(`/donations/${createdId}`)}>
              View Donation & Matches
            </Button>
            <Button variant="secondary" onClick={() => { setCreatedId(null); }}>
              Create Another
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Back nav */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-200 mb-6 transition-colors"
      >
        <ArrowLeft className="size-4" /> Back
      </button>

      <h1 className="text-2xl font-bold text-gray-100 mb-1">Create Food Donation</h1>
      <p className="text-sm text-gray-500 mb-6">
        Fill in the details about the surplus food you'd like to donate.
      </p>

      <Card>
        <DonationForm onSubmit={handleSubmit} submitLabel="Create Donation" />
      </Card>
    </div>
  );
}
