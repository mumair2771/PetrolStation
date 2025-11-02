import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError, ErrorCodes } from '@/lib/api-response';
import { requireAuth, requireRole, validateStationAccess } from '@/lib/session';
import { createStorageTankSchema } from '@/lib/validations';

/**
 * GET /api/tanks
 * List all storage tanks for accessible stations
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const stationId = searchParams.get('stationId');

    const validatedStationId = await validateStationAccess(user, stationId || undefined);

    const tanks = await prisma.storageTank.findMany({
      where: {
        stationId: validatedStationId,
      },
      include: {
        fuelType: true,
        _count: {
          select: {
            calibrationPoints: true,
          },
        },
      },
      orderBy: {
        tankNumber: 'asc',
      },
    });

    return successResponse(tanks);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/tanks
 * Create a new storage tank
 * Requires: OWNER or MANAGER role
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    requireRole(user, ['OWNER', 'MANAGER']);

    const body = await request.json();
    const { stationId, ...data } = body;
    
    const validatedStationId = await validateStationAccess(user, stationId);
    const validated = createStorageTankSchema.parse(data);

    // Check for duplicate tank number at station
    const existing = await prisma.storageTank.findFirst({
      where: {
        stationId: validatedStationId,
        tankNumber: validated.tankNumber,
      },
    });

    if (existing) {
      return errorResponse(
        ErrorCodes.DUPLICATE_ENTRY,
        'A tank with this number already exists at this station',
        { field: 'tankNumber' },
        409
      );
    }

    // Validate fuel type exists in organization
    const fuelType = await prisma.fuelType.findFirst({
      where: {
        id: validated.fuelTypeId,
        organizationId: user.organizationId,
      },
    });

    if (!fuelType) {
      return errorResponse(
        ErrorCodes.NOT_FOUND,
        'Fuel type not found',
        { field: 'fuelTypeId' },
        404
      );
    }

    const tank = await prisma.storageTank.create({
      data: {
        ...validated,
        stationId: validatedStationId,
      },
      include: {
        fuelType: true,
      },
    });

    return successResponse(tank, 'Storage tank created successfully', 201);
  } catch (error) {
    return handleApiError(error);
  }
}
