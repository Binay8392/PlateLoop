/**
 * BUGGY VERSION — donationSchema.buggy.ts
 * DELIBERATE DEFECTS:
 *   - Bug 6: Quantity validation accepts zero or negative numbers
 *   - Bug 7: Allows pickup deadline to be before preparation time
 */

import { z } from 'zod';

export const buggyDonationSchema = z
  .object({
    foodName: z.string().min(2),
    category: z.string(),
    // BUG 6: Removed .positive() constraint — accepts 0 and negative numbers
    quantity: z.number(),
    unit: z.string(),
    preparedAt: z.string(),
    pickupDeadline: z.string(),
    storageType: z.string(),
  });

export function parseDonationFormBuggy(raw: unknown) {
  const result = buggyDonationSchema.safeParse(raw);
  if (result.success) {
    return { success: true as const, data: result.data };
  }
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join('.');
    errors[field] = issue.message;
  }
  return { success: false as const, errors };
}

