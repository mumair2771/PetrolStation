import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError, ErrorCodes } from '@/lib/api-response';
import { requireAuth, requireRole } from '@/lib/session';
import { createFuelTypeSchema } from '@/lib/validations';

/**
 * GET /api/fuel-types
 * List all fuel types for the user's organization
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();

    const fuelTypes = await prisma.fuelType.findMany({
      where: {
        organizationId: user.organizationId,
      },
      orderBy: {
        name: 'asc',
      },
    });

    return successResponse(fuelTypes);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/fuel-types
 * Create a new fuel type
 * Requires: OWNER or MANAGER role
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    requireRole(user, ['OWNER', 'MANAGER']);

    const body = await request.json();
    const validated = createFuelTypeSchema.parse(body);

    // Check for duplicate code in organization
    const existing = await prisma.fuelType.findFirst({
      where: {
        organizationId: user.organizationId,
        code: validated.code,
      },
    });

    if (existing) {
      return errorResponse(
        ErrorCodes.DUPLICATE_ENTRY,
        'A fuel type with this code already exists',
        { field: 'code' },
        409
      );
    }

    const fuelType = await prisma.fuelType.create({
      data: {
        ...validated,
        organizationId: user.organizationId,
      },
    });

    return successResponse(fuelType, 'Fuel type created successfully', 201);
  } catch (error) {
    return handleApiError(error);
  }
}
