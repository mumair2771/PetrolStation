import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError, ErrorCodes } from '@/lib/api-response';
import { requireAuth, requireRole, canAccessStation } from '@/lib/session';
import { updateStorageTankSchema } from '@/lib/validations';

/**
 * GET /api/tanks/[id]
 * Get a single storage tank
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();

    const tank = await prisma.storageTank.findUnique({
      where: { id: params.id },
      include: {
        fuelType: true,
        station: true,
        calibrationPoints: {
          orderBy: { dipCm: 'asc' },
        },
      },
    });

    if (!tank) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Storage tank not found', undefined, 404);
    }

    // Check station access
    const hasAccess = await canAccessStation(user.id, tank.stationId);
    if (!hasAccess) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Cannot access this tank', undefined, 403);
    }

    return successResponse(tank);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PUT /api/tanks/[id]
 * Update a storage tank
 * Requires: OWNER or MANAGER role
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();
    requireRole(user, ['OWNER', 'MANAGER']);

    const body = await request.json();
    const validated = updateStorageTankSchema.parse(body);

    // Check ownership and access
    const existing = await prisma.storageTank.findUnique({
      where: { id: params.id },
    });

    if (!existing) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Storage tank not found', undefined, 404);
    }

    const hasAccess = await canAccessStation(user.id, existing.stationId);
    if (!hasAccess) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Cannot access this tank', undefined, 403);
    }

    // Check for duplicate tank number if being updated
    if (validated.tankNumber && validated.tankNumber !== existing.tankNumber) {
      const duplicate = await prisma.storageTank.findFirst({
        where: {
          stationId: existing.stationId,
          tankNumber: validated.tankNumber,
          id: { not: params.id },
        },
      });

      if (duplicate) {
        return errorResponse(
          ErrorCodes.DUPLICATE_ENTRY,
          'A tank with this number already exists at this station',
          { field: 'tankNumber' },
          409
        );
      }
    }

    const tank = await prisma.storageTank.update({
      where: { id: params.id },
      data: validated,
      include: {
        fuelType: true,
      },
    });

    return successResponse(tank, 'Storage tank updated successfully');
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/tanks/[id]
 * Delete (soft delete) a storage tank
 * Requires: OWNER role
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();
    requireRole(user, ['OWNER']);

    const existing = await prisma.storageTank.findUnique({
      where: { id: params.id },
    });

    if (!existing) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Storage tank not found', undefined, 404);
    }

    const hasAccess = await canAccessStation(user.id, existing.stationId);
    if (!hasAccess) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Cannot access this tank', undefined, 403);
    }

    const tank = await prisma.storageTank.update({
      where: { id: params.id },
      data: { isActive: false },
    });

    return successResponse(tank, 'Storage tank deleted successfully');
  } catch (error) {
    return handleApiError(error);
  }
}
