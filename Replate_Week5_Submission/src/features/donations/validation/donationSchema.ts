/**
 * donationSchema.ts — Zod validation schemas for food donation forms
 *
 * WHY Zod: Provides runtime type-safety at the boundary between user input
 * and application logic. TypeScript alone only enforces types at compile time;
 * Zod validates actual user-supplied data at runtime and produces structured
 * error messages suitable for displaying in form UIs.
 *
 * Schema is kept here (not in the component) so that:
 *   1. The same validation runs in both UI and service layer (DRY).
 *   2. Tests can validate the schema without rendering any component (Week 3).
 */

import { z } from 'zod';
import type { FoodCategory, FoodUnit, StorageType } from '../../matching/types';

// ─── Enum validators ──────────────────────────────────────────────────────────

const FOOD_CATEGORIES: [FoodCategory, ...FoodCategory[]] = [
  'COOKED_MEAL',
  'BAKED_GOODS',
  'RAW_PRODUCE',
  'DAIRY',
  'PACKAGED_FOOD',
  'BEVERAGES',
  'MIXED',
  'OTHER',
];

const FOOD_UNITS: [FoodUnit, ...FoodUnit[]] = [
  'MEALS',
  'KG',
  'LITRES',
  'SERVINGS',
  'BOXES',
  'PACKETS',
];

const STORAGE_TYPES: [StorageType, ...StorageType[]] = [
  'AMBIENT',
  'REFRIGERATED',
  'FROZEN',
  'HOT_HOLD',
];

// ─── Base donation schema ─────────────────────────────────────────────────────

export const baseDonationSchema = z.object({
  foodName: z
    .string({ required_error: 'Food name is required' })
    .min(2, 'Food name must be at least 2 characters')
    .max(100, 'Food name must be 100 characters or fewer')
    .trim(),

  category: z.enum(FOOD_CATEGORIES, {
    required_error: 'Category is required',
    invalid_type_error: 'Please select a valid category',
  }),

  quantity: z
    .number({ required_error: 'Quantity is required', invalid_type_error: 'Quantity must be a number' })
    .positive('Quantity must be greater than 0')
    .finite('Quantity must be a valid number'),

  unit: z.enum(FOOD_UNITS, {
    required_error: 'Unit is required',
    invalid_type_error: 'Please select a valid unit',
  }),

  preparedAt: z
    .string({ required_error: 'Preparation time is required' })
    .datetime({ message: 'Preparation time must be a valid date/time' }),

  pickupDeadline: z
    .string({ required_error: 'Pickup deadline is required' })
    .datetime({ message: 'Pickup deadline must be a valid date/time' }),

  storageType: z.enum(STORAGE_TYPES, {
    required_error: 'Storage type is required',
    invalid_type_error: 'Please select a valid storage type',
  }),

  // Location is optional but constrained when provided
  latitude: z
    .number()
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90')
    .optional(),

  longitude: z
    .number()
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180')
    .optional(),

  address: z.string().max(255, 'Address must be 255 characters or fewer').optional(),
});

export const donationSchema = baseDonationSchema.refine(
  (data) => new Date(data.pickupDeadline) > new Date(data.preparedAt),
  {
    message: 'Pickup deadline must be later than the preparation time',
    path: ['pickupDeadline'],
  },
);

// ─── Derived TypeScript type from schema ──────────────────────────────────────

export type DonationFormData = z.infer<typeof donationSchema>;

// ─── Partial schema for updates (all fields optional) ─────────────────────────

export const updateDonationSchema = baseDonationSchema.partial().refine(
  (data) => {
    // Only validate the cross-field rule if both fields are present in the update
    if (data.pickupDeadline && data.preparedAt) {
      return new Date(data.pickupDeadline) > new Date(data.preparedAt);
    }
    return true;
  },
  {
    message: 'Pickup deadline must be later than the preparation time',
    path: ['pickupDeadline'],
  },
);


// ─── Helper: parse and return structured errors ───────────────────────────────

/**
 * Safely parse donation form data. Returns typed data or a field-keyed error map.
 */
export function parseDonationForm(
  raw: unknown,
): { success: true; data: DonationFormData } | { success: false; errors: Record<string, string> } {
  const result = donationSchema.safeParse(raw);

  if (result.success) {
    return { success: true, data: result.data };
  }

  // Flatten Zod errors into { fieldName: message } map for easy UI binding
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join('.');
    if (field && !errors[field]) {
      errors[field] = issue.message;
    }
  }

  return { success: false, errors };
}
