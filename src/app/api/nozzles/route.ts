import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError, ErrorCodes } from '@/lib/api-response';
import { requireAuth, requireRole, validateStationAccess } from '@/lib/session';
import { createNozzleSchema } from '@/lib/validations';

/**
 * GET /api/nozzles
 * List all nozzles for accessible stations
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const stationId = searchParams.get('stationId');
    const pumpId = searchParams.get('pumpId');

    const validatedStationId = await validateStationAccess(user, stationId || undefined);

    const nozzles = await prisma.nozzle.findMany({
      where: {
        stationId: validatedStationId,
        ...(pumpId && { pumpId }),
      },
      include: {
        pump: true,
        fuelType: true,
        tank: true,
      },
      orderBy: {
        nozzleNumber: 'asc',
      },
    });

    return successResponse(nozzles);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/nozzles
 * Create a new nozzle
 * Requires: OWNER or MANAGER role
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    requireRole(user, ['OWNER', 'MANAGER']);

    const body = await request.json();
    const { stationId, ...data } = body;
    
    const validatedStationId = await validateStationAccess(user, stationId);
    const validated = createNozzleSchema.parse(data);

    // Check for duplicate nozzle number at station
    const existing = await prisma.nozzle.findFirst({
      where: {
        stationId: validatedStationId,
        nozzleNumber: validated.nozzleNumber,
      },
    });

    if (existing) {
      return errorResponse(
        ErrorCodes.DUPLICATE_ENTRY,
        'A nozzle with this number already exists at this station',
        { field: 'nozzleNumber' },
        409
      );
    }

    // Validate pump belongs to station
    const pump = await prisma.pump.findFirst({
      where: {
        id: validated.pumpId,
        stationId: validatedStationId,
      },
    });

    if (!pump) {
      return errorResponse(
        ErrorCodes.NOT_FOUND,
        'Pump not found at this station',
        { field: 'pumpId' },
        404
      );
    }

    // Validate tank belongs to station
    const tank = await prisma.storageTank.findFirst({
      where: {
        id: validated.tankId,
        stationId: validatedStationId,
      },
    });

    if (!tank) {
      return errorResponse(
        ErrorCodes.NOT_FOUND,
        'Tank not found at this station',
        { field: 'tankId' },
        404
      );
    }

    // Validate fuel type matches tank
    if (tank.fuelTypeId !== validated.fuelTypeId) {
      return errorResponse(
        ErrorCodes.INVALID_INPUT,
        'Fuel type must match the selected tank',
        { field: 'fuelTypeId' },
        400
      );
    }

    const nozzle = await prisma.nozzle.create({
      data: {
        ...validated,
        stationId: validatedStationId,
      },
      include: {
        pump: true,
        fuelType: true,
        tank: true,
      },
    });

    return successResponse(nozzle, 'Nozzle created successfully', 201);
  } catch (error) {
    return handleApiError(error);
  }
}
