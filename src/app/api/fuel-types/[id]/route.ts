import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError, ErrorCodes } from '@/lib/api-response';
import { requireAuth, requireRole } from '@/lib/session';
import { updateFuelTypeSchema } from '@/lib/validations';

/**
 * GET /api/fuel-types/[id]
 * Get a single fuel type
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();

    const fuelType = await prisma.fuelType.findFirst({
      where: {
        id: params.id,
        organizationId: user.organizationId,
      },
    });

    if (!fuelType) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Fuel type not found', undefined, 404);
    }

    return successResponse(fuelType);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PUT /api/fuel-types/[id]
 * Update a fuel type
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
    const validated = updateFuelTypeSchema.parse(body);

    // Check ownership
    const existing = await prisma.fuelType.findFirst({
      where: {
        id: params.id,
        organizationId: user.organizationId,
      },
    });

    if (!existing) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Fuel type not found', undefined, 404);
    }

    // Check for duplicate code if code is being updated
    if (validated.code && validated.code !== existing.code) {
      const duplicate = await prisma.fuelType.findFirst({
        where: {
          organizationId: user.organizationId,
          code: validated.code,
          id: { not: params.id },
        },
      });

      if (duplicate) {
        return errorResponse(
          ErrorCodes.DUPLICATE_ENTRY,
          'A fuel type with this code already exists',
          { field: 'code' },
          409
        );
      }
    }

    const fuelType = await prisma.fuelType.update({
      where: { id: params.id },
      data: validated,
    });

    return successResponse(fuelType, 'Fuel type updated successfully');
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/fuel-types/[id]
 * Delete (soft delete) a fuel type
 * Requires: OWNER role
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();
    requireRole(user, ['OWNER']);

    // Check ownership
    const existing = await prisma.fuelType.findFirst({
      where: {
        id: params.id,
        organizationId: user.organizationId,
      },
    });

    if (!existing) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Fuel type not found', undefined, 404);
    }

    // Soft delete by setting isActive to false
    const fuelType = await prisma.fuelType.update({
      where: { id: params.id },
      data: { isActive: false },
    });

    return successResponse(fuelType, 'Fuel type deleted successfully');
  } catch (error) {
    return handleApiError(error);
  }
}
