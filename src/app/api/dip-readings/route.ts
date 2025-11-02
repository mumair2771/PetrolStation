import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError, ErrorCodes } from '@/lib/api-response';
import { requireAuth, requireRole, validateStationAccess } from '@/lib/session';
import { createDipReadingSchema } from '@/lib/validations';
import { interpolateVolume } from '@/lib/utils';

/**
 * GET /api/dip-readings
 * List dip readings for a station
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const stationId = searchParams.get('stationId');
    const tankId = searchParams.get('tankId');
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    const validatedStationId = await validateStationAccess(user, stationId || user.stationId);

    const dipReadings = await prisma.dailyDipReading.findMany({
      where: {
        stationId: validatedStationId,
        ...(tankId && { tankId }),
        ...(from && to && {
          readingDate: {
            gte: new Date(from),
            lte: new Date(to),
          },
        }),
      },
      include: {
        tank: {
          include: {
            fuelType: true,
          },
        },
      },
      orderBy: [
        { readingDate: 'desc' },
        { readingTime: 'desc' },
      ],
      take: 100,
    });

    return successResponse(dipReadings);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/dip-readings
 * Create a new dip reading
 * Requires: OPERATOR, MANAGER, or OWNER role
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    requireRole(user, ['OPERATOR', 'MANAGER', 'OWNER']);

    const body = await request.json();
    const { stationId, ...data } = body;
    
    const validatedStationId = await validateStationAccess(user, stationId || user.stationId);
    const validated = createDipReadingSchema.parse(data);

    // Get tank with calibration points
    const tank = await prisma.storageTank.findFirst({
      where: {
        id: validated.tankId,
        stationId: validatedStationId,
        isActive: true,
      },
      include: {
        calibrationPoints: {
          orderBy: { dipCm: 'asc' },
        },
        fuelType: true,
      },
    });

    if (!tank) {
      return errorResponse(
        ErrorCodes.NOT_FOUND,
        'Tank not found or inactive',
        { field: 'tankId' },
        404
      );
    }

    // Calculate volume from dip reading using calibration points
    let calculatedVolume = 0;
    if (tank.calibrationPoints.length >= 2) {
      const calibrationData = tank.calibrationPoints.map((point) => ({
        dipCm: Number(point.dipCm),
        volumeLiters: Number(point.volumeLiters),
      }));
      calculatedVolume = interpolateVolume(Number(validated.dipReadingCm), calibrationData);
    } else {
      return errorResponse(
        ErrorCodes.INVALID_INPUT,
        'Tank does not have calibration points configured',
        { field: 'tankId' },
        400
      );
    }

    // Combine date and time
    const readingDateTime = new Date(`${validated.readingDate}T${data.readingTime || '00:00'}:00`);

    // Create dip reading
    const dipReading = await prisma.dailyDipReading.create({
      data: {
        stationId: validatedStationId,
        tankId: validated.tankId,
        fuelTypeId: tank.fuelTypeId,
        readingDate: new Date(validated.readingDate),
        readingTime: data.readingTime || '00:00',
        readingType: validated.readingType,
        dipReadingCm: validated.dipReadingCm,
        calculatedVolumeLiters: calculatedVolume,
        temperatureC: validated.temperatureC,
        waterLevelCm: validated.waterLevelCm,
        recordedBy: user.id,
        notes: validated.notes,
      },
      include: {
        tank: {
          include: {
            fuelType: true,
          },
        },
      },
    });

    return successResponse(dipReading, 'Dip reading recorded successfully', 201);
  } catch (error) {
    return handleApiError(error);
  }
}
