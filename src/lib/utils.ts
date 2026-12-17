/**
 * utils.ts — Shared utility helpers
 */

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Merge Tailwind CSS class names without conflicts */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Format a date/ISO string to human-readable local time */
export function formatDateTime(isoString: string): string {
  return new Date(isoString).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    hour12: true,
  });
}

/** Format just the time portion */
export function formatTime(isoString: string): string {
  return new Date(isoString).toLocaleString('en-IN', {
    timeStyle: 'short',
    hour12: true,
  });
}

/** Format just the date portion */
export function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString('en-IN', {
    dateStyle: 'medium',
  });
}

/** Format quantity value and unit */
export function formatQuantity(val: number, unit: string): string {
  return `${val} ${unit}`;
}

/**
 * Format hours remaining until a deadline as a human-readable string.
 */
export function formatTimeRemaining(isoDeadline: string): string {
  const msRemaining = new Date(isoDeadline).getTime() - Date.now();
  if (msRemaining <= 0) return 'Expired';

  const totalMinutes = Math.floor(msRemaining / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) return `${minutes} min left`;
  if (minutes === 0) return `${hours} h left`;
  return `${hours} h ${minutes} min left`;
}

/** Get structured time remaining details including urgency flag */
export function getTimeRemainingDetails(isoDeadline: string): { isUrgent: boolean; text: string } {
  const text = formatTimeRemaining(isoDeadline);
  const isUrgent = text === 'Expired' || text.includes('min') || (text.includes('h') && parseInt(text) <= 2);
  return { isUrgent, text };
}

/** Convert a local datetime-local input value to an ISO string */
export function localDatetimeToISO(localDatetime: string): string {
  return new Date(localDatetime).toISOString();
}

/** Convert an ISO string to the value format expected by datetime-local inputs */
export function isoToLocalDatetime(isoString: string): string {
  const date = new Date(isoString);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Map match score to a label */
export function matchScoreLabel(score: number): string {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 50) return 'Fair';
  return 'Poor';
}

/** Map urgency score to a label */
export function urgencyLabel(score: number): string {
  if (score >= 100) return 'Very High';
  if (score >= 85) return 'High';
  if (score >= 60) return 'Moderate';
  return 'Low';
}

/** Format enum category to human-readable Title Case */
export function formatCategory(cat: string): string {
  return cat
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/** Format enum storage type to human-readable Title Case */
export function formatStorageType(storage: string): string {
  return storage
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

