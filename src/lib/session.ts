import { getServerSession } from 'next-auth';
import { authOptions } from './auth';
import { prisma } from './prisma';

export type UserSession = {
  id: string;
  email: string;
  name: string;
  role: 'OWNER' | 'MANAGER' | 'OPERATOR' | 'ACCOUNTANT';
  organizationId: string;
  stationId: string | null;
};

/**
 * Get current user session
 */
export async function getCurrentUser(): Promise<UserSession | null> {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    return null;
  }

  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    role: session.user.role as UserSession['role'],
    organizationId: session.user.organizationId,
    stationId: session.user.stationId,
  };
}

/**
 * Require authenticated user or throw
 */
export async function requireAuth(): Promise<UserSession> {
  const user = await getCurrentUser();
  
  if (!user) {
    throw new Error('Unauthorized');
  }
  
  return user;
}

/**
 * Check if user has required role
 */
export function hasRole(user: UserSession, roles: UserSession['role'][]): boolean {
  return roles.includes(user.role);
}

/**
 * Require specific role or throw
 */
export function requireRole(user: UserSession, roles: UserSession['role'][]): void {
  if (!hasRole(user, roles)) {
    throw new Error('Forbidden: Insufficient permissions');
  }
}

/**
 * Check if user can access station
 */
export async function canAccessStation(userId: string, stationId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { stationId: true, organizationId: true },
  });

  if (!user) return false;

  // If user has a specific station, must match
  if (user.stationId && user.stationId !== stationId) {
    return false;
  }

  // Check if station belongs to user's organization
  const station = await prisma.station.findUnique({
    where: { id: stationId },
    select: { organizationId: true },
  });

  return station?.organizationId === user.organizationId;
}

/**
 * Get user's accessible station IDs
 */
export async function getAccessibleStationIds(user: UserSession): Promise<string[]> {
  if (user.stationId) {
    // User is assigned to specific station
    return [user.stationId];
  }

  // User can access all stations in their organization
  const stations = await prisma.station.findMany({
    where: { organizationId: user.organizationId },
    select: { id: true },
  });

  return stations.map((s: { id: string }) => s.id);
}

/**
 * Validate station access and return station ID
 */
export async function validateStationAccess(
  user: UserSession,
  requestedStationId?: string
): Promise<string> {
  const accessibleStationIds = await getAccessibleStationIds(user);

  if (accessibleStationIds.length === 0) {
    throw new Error('No accessible stations');
  }

  // If station ID provided, validate access
  if (requestedStationId) {
    if (!accessibleStationIds.includes(requestedStationId)) {
      throw new Error('Forbidden: Cannot access this station');
    }
    return requestedStationId;
  }

  // If user has specific station, use it
  if (user.stationId) {
    return user.stationId;
  }

  // Otherwise, require station ID to be specified
  throw new Error('Station ID is required');
}
