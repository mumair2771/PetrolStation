import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format number as Pakistani Rupees
 */
export function formatPKR(amount: number | string): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

/**
 * Format volume in liters
 */
export function formatLiters(liters: number | string): string {
  const num = typeof liters === 'string' ? parseFloat(liters) : liters;
  return `${num.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 3 })} L`;
}

/**
 * Validate Pakistani phone number (03XXXXXXXXX)
 */
export function validatePakistaniPhone(phone: string): boolean {
  return /^03\d{9}$/.test(phone);
}

/**
 * Validate CNIC format (XXXXX-XXXXXXX-X)
 */
export function validateCNIC(cnic: string): boolean {
  return /^\d{5}-\d{7}-\d$/.test(cnic);
}

/**
 * Normalize CNIC (remove dashes)
 */
export function normalizeCNIC(cnic: string): string {
  return cnic.replace(/-/g, '');
}

/**
 * Format CNIC with dashes
 */
export function formatCNIC(cnic: string): string {
  const normalized = normalizeCNIC(cnic);
  if (normalized.length !== 13) return cnic;
  return `${normalized.slice(0, 5)}-${normalized.slice(5, 12)}-${normalized.slice(12)}`;
}

/**
 * Convert UTC date to Pakistan Time (Asia/Karachi)
 */
export function toPKT(date: Date): Date {
  return new Date(date.toLocaleString('en-US', { timeZone: 'Asia/Karachi' }));
}

/**
 * Get business day start in PKT
 */
export function getBusinessDayStart(date: Date, startTime: string = '00:00'): Date {
  const [hours, minutes] = startTime.split(':').map(Number);
  const pktDate = toPKT(date);
  pktDate.setHours(hours, minutes, 0, 0);
  return pktDate;
}

/**
 * Calculate percentage variance
 */
export function calculateVariancePercent(expected: number, actual: number): number {
  if (expected === 0) return 0;
  return ((actual - expected) / expected) * 100;
}

/**
 * Check if variance exceeds threshold
 */
export function isVarianceExceeded(
  expected: number,
  actual: number,
  thresholdPercent: number
): boolean {
  const variance = Math.abs(calculateVariancePercent(expected, actual));
  return variance > thresholdPercent;
}

/**
 * Generate idempotency key
 */
export function generateIdempotencyKey(): string {
  return crypto.randomUUID();
}

/**
 * Interpolate volume from dip reading using calibration points
 */
export function interpolateVolume(
  dipCm: number,
  calibrationPoints: Array<{ dipCm: number; volumeLiters: number }>
): number {
  // Sort by dip
  const sorted = [...calibrationPoints].sort((a, b) => a.dipCm - b.dipCm);

  // Find exact match
  const exact = sorted.find((p) => p.dipCm === dipCm);
  if (exact) return exact.volumeLiters;

  // Find surrounding points for interpolation
  let lower = sorted[0];
  let upper = sorted[sorted.length - 1];

  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i].dipCm <= dipCm && sorted[i + 1].dipCm >= dipCm) {
      lower = sorted[i];
      upper = sorted[i + 1];
      break;
    }
  }

  // Linear interpolation
  if (lower.dipCm === upper.dipCm) return lower.volumeLiters;

  const ratio = (dipCm - lower.dipCm) / (upper.dipCm - lower.dipCm);
  return lower.volumeLiters + ratio * (upper.volumeLiters - lower.volumeLiters);
}

/**
 * Safe decimal conversion for Prisma Decimal type
 */
export function toDecimal(value: number | string): number {
  return typeof value === 'string' ? parseFloat(value) : value;
}
