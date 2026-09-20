import { useState, type FormEvent } from 'react';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Button } from '../../../components/ui/Button';
import { parseDonationForm, type DonationFormData } from '../validation/donationSchema';
import { isoToLocalDatetime, localDatetimeToISO } from '../../../lib/utils';

interface DonationFormProps {
  initialValues?: Partial<DonationFormData>;
  onSubmit: (data: DonationFormData) => Promise<void>;
  submitLabel?: string;
}

const CATEGORY_OPTIONS = [
  { value: 'COOKED_MEAL',   label: 'Cooked Meal' },
  { value: 'BAKED_GOODS',   label: 'Baked Goods' },
  { value: 'RAW_PRODUCE',   label: 'Raw Produce' },
  { value: 'DAIRY',         label: 'Dairy' },
  { value: 'PACKAGED_FOOD', label: 'Packaged Food' },
  { value: 'BEVERAGES',     label: 'Beverages' },
  { value: 'MIXED',         label: 'Mixed' },
  { value: 'OTHER',         label: 'Other' },
];

const UNIT_OPTIONS = [
  { value: 'MEALS',    label: 'Meals' },
  { value: 'KG',       label: 'Kilograms (kg)' },
  { value: 'LITRES',   label: 'Litres' },
  { value: 'SERVINGS', label: 'Servings' },
  { value: 'BOXES',    label: 'Boxes' },
  { value: 'PACKETS',  label: 'Packets' },
];

const STORAGE_OPTIONS = [
  { value: 'AMBIENT',      label: 'Ambient (room temperature)' },
  { value: 'REFRIGERATED', label: 'Refrigerated (2–8 °C)' },
  { value: 'FROZEN',       label: 'Frozen (below −18 °C)' },
  { value: 'HOT_HOLD',     label: 'Hot Hold (60 °C+)' },
];

/** Default prepared_at = now, pickup deadline = now + 4h */
function defaultPreparedAt() {
  return isoToLocalDatetime(new Date().toISOString());
}
function defaultDeadline() {
  return isoToLocalDatetime(new Date(Date.now() + 4 * 3600000).toISOString());
}

export function DonationForm({ initialValues, onSubmit, submitLabel = 'Create Donation' }: DonationFormProps) {
  const [foodName, setFoodName]       = useState(initialValues?.foodName ?? '');
  const [category, setCategory]       = useState(initialValues?.category ?? '');
  const [quantity, setQuantity]       = useState(String(initialValues?.quantity ?? ''));
  const [unit, setUnit]               = useState(initialValues?.unit ?? '');
  const [preparedAt, setPreparedAt]   = useState(initialValues?.preparedAt ? isoToLocalDatetime(initialValues.preparedAt) : defaultPreparedAt());
  const [deadline, setDeadline]       = useState(initialValues?.pickupDeadline ? isoToLocalDatetime(initialValues.pickupDeadline) : defaultDeadline());
  const [storageType, setStorageType] = useState(initialValues?.storageType ?? '');
  const [address, setAddress]         = useState(initialValues?.address ?? '');
  const [lat, setLat]                 = useState(String(initialValues?.latitude ?? ''));
  const [lon, setLon]                 = useState(String(initialValues?.longitude ?? ''));

  const [errors, setErrors]   = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError]   = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    // Build raw object — quantity and coords need parsing from strings
    const raw = {
      foodName,
      category,
      quantity: parseFloat(quantity),
      unit,
      preparedAt:     localDatetimeToISO(preparedAt),
      pickupDeadline: localDatetimeToISO(deadline),
      storageType,
      address:    address || undefined,
      latitude:   lat ? parseFloat(lat) : undefined,
      longitude:  lon ? parseFloat(lon) : undefined,
    };

    const result = parseDonationForm(raw);

    if (!result.success) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      await onSubmit(result.data);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {/* Food name */}
      <Input
        label="Food Name"
        id="food-name"
        required
        value={foodName}
        onChange={(e) => setFoodName(e.target.value)}
        error={errors.foodName}
        placeholder="e.g. Vegetable Biryani"
      />

      {/* Category + Unit */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          label="Category"
          id="category"
          required
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          options={CATEGORY_OPTIONS}
          placeholder="Select category"
          error={errors.category}
        />
        <Select
          label="Unit"
          id="unit"
          required
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          options={UNIT_OPTIONS}
          placeholder="Select unit"
          error={errors.unit}
        />
      </div>

      {/* Quantity */}
      <Input
        label="Quantity"
        id="quantity"
        required
        type="number"
        min="1"
        step="1"
        value={quantity}
        onChange={(e) => setQuantity(e.target.value)}
        error={errors.quantity}
        placeholder="e.g. 80"
      />

      {/* Storage type */}
      <Select
        label="Storage Type"
        id="storage-type"
        required
        value={storageType}
        onChange={(e) => setStorageType(e.target.value)}
        options={STORAGE_OPTIONS}
        placeholder="Select storage type"
        error={errors.storageType}
      />

      {/* Dates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Prepared At"
          id="prepared-at"
          required
          type="datetime-local"
          value={preparedAt}
          onChange={(e) => setPreparedAt(e.target.value)}
          error={errors.preparedAt}
        />
        <Input
          label="Pickup Deadline"
          id="pickup-deadline"
          required
          type="datetime-local"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          error={errors.pickupDeadline}
          hint="Must be after preparation time"
        />
      </div>

      {/* Location */}
      <fieldset className="space-y-3">
        <legend className="form-label">Location (optional but improves matching)</legend>
        <Input
          label="Address"
          id="address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="e.g. 12 MG Road, Bengaluru"
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Latitude"
            id="latitude"
            type="number"
            step="any"
            value={lat}
            onChange={(e) => setLat(e.target.value)}
            error={errors.latitude}
            placeholder="-90 to 90"
          />
          <Input
            label="Longitude"
            id="longitude"
            type="number"
            step="any"
            value={lon}
            onChange={(e) => setLon(e.target.value)}
            error={errors.longitude}
            placeholder="-180 to 180"
          />
        </div>
      </fieldset>

      {/* Global submit error */}
      {submitError && (
        <p className="text-sm text-red-400 bg-red-900/20 border border-red-800 rounded-lg px-4 py-3">
          {submitError}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  );
}
