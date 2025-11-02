import { prisma } from './prisma';
import crypto from 'crypto';

/**
 * Idempotency store for transactional endpoints
 */
export class IdempotencyStore {
  /**
   * Check if idempotency key exists and return cached response
   */
  static async get(
    key: string,
    userId: string,
    endpoint: string
  ): Promise<any | null> {
    // In production, use Redis for better performance
    // For now, we'll use a simple in-memory approach with database fallback
    
    // Check if we have a cached response (implement with Redis/Upstash in production)
    // For MVP, we'll skip this and rely on unique constraints
    
    return null;
  }

  /**
   * Store idempotency key with response
   */
  static async set(
    key: string,
    userId: string,
    endpoint: string,
    response: any,
    ttl: number = 86400 // 24 hours
  ): Promise<void> {
    // Store in Redis/Upstash with TTL
    // For MVP, we'll handle this at the database level with unique constraints
  }

  /**
   * Generate hash for idempotency conflict detection
   */
  static hashPayload(payload: any): string {
    return crypto
      .createHash('sha256')
      .update(JSON.stringify(payload))
      .digest('hex');
  }
}

/**
 * Extract idempotency key from headers
 */
export function getIdempotencyKey(headers: Headers): string | null {
  return headers.get('idempotency-key') || headers.get('Idempotency-Key');
}

/**
 * Validate idempotency key format
 */
export function validateIdempotencyKey(key: string | null): boolean {
  if (!key) return false;
  
  // Must be a valid UUID
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(key);
}
