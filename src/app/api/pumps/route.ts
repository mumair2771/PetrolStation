import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError, ErrorCodes } from '@/lib/api-response';
import { requireAuth, requireRole, validateStationAccess } from '@/lib/session';
import { createPumpSchema } from '@/lib/validations';

/**
 * GET /api/pumps
 * List all pumps for accessible stations
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const stationId = searchParams.get('stationId');

    const validatedStationId = await validateStationAccess(user, stationId || undefined);

    const pumps = await prisma.pump.findMany({
      where: {
        stationId: validatedStationId,
      },
      include: {
        nozzles: {
          include: {
            fuelType: true,
          },
        },
      },
      orderBy: {
        pumpNumber: 'asc',
      },
    });

    return successResponse(pumps);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/pumps
 * Create a new pump
 * Requires: OWNER or MANAGER role
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    requireRole(user, ['OWNER', 'MANAGER']);

    const body = await request.json();
    const { stationId, ...data } = body;
    
    const validatedStationId = await validateStationAccess(user, stationId);
    const validated = createPumpSchema.parse(data);

    // Check for duplicate pump number at station
    const existing = await prisma.pump.findFirst({
      where: {
        stationId: validatedStationId,
        pumpNumber: validated.pumpNumber,
      },
    });

    if (existing) {
      return errorResponse(
        ErrorCodes.DUPLICATE_ENTRY,
        'A pump with this number already exists at this station',
        { field: 'pumpNumber' },
        409
      );
    }

    const pump = await prisma.pump.create({
      data: {
        ...validated,
        stationId: validatedStationId,
      },
    });

    return successResponse(pump, 'Pump created successfully', 201);
  } catch (error) {
    return handleApiError(error);
  }
}
