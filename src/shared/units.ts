import type { EpochMs, Paise } from './types.ts';

/**
 * Strict 5-minute payment window duration in milliseconds (300,000 ms).
 * Guests must complete the direct UPI payment before this timeout expires.
 */
export const PAYMENT_WINDOW_MS: EpochMs = 5 * 60 * 1000;

/**
 * Converts integer paise to standard Indian Rupee string formatting.
 * Examples:
 *   formatPaiseToInr(15000) => "₹150.00"
 *   formatPaiseToInr(20000) => "₹200.00"
 *   formatPaiseToInr(50)    => "₹0.50"
 */
export function formatPaiseToInr(paise: Paise): string {
  if (!Number.isFinite(paise)) return '₹0.00';
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

/**
 * Converts rupee amount to integer paise, strictly rounding to integer to prevent float inaccuracies.
 * Example:
 *   inrToPaise(150.00) => 15000
 */
export function inrToPaise(inr: number): Paise {
  return Math.round(inr * 100);
}

/**
 * Formats epoch milliseconds into a localized human-readable timestamp (IST / UTC).
 */
export function formatEpochMs(epochMs: EpochMs): string {
  if (!epochMs || !Number.isFinite(epochMs)) return 'Invalid Date';
  return new Date(epochMs).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

/**
 * Formats remaining milliseconds into mm:ss countdown format.
 */
export function formatCountdown(remainingMs: number): string {
  if (remainingMs <= 0) return '00:00';
  const totalSeconds = Math.floor(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}
