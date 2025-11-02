import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError, ErrorCodes } from '@/lib/api-response';
import { requireAuth, requireRole, canAccessStation } from '@/lib/session';
import { importCalibrationPointsSchema } from '@/lib/validations';

/**
 * POST /api/tanks/[id]/calibration
 * Import calibration points for a tank
 * Requires: OWNER or MANAGER role
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();
    requireRole(user, ['OWNER', 'MANAGER']);

    const body = await request.json();
    const validated = importCalibrationPointsSchema.parse({
      tankId: params.id,
      points: body.points,
    });

    // Check tank exists and user has access
    const tank = await prisma.storageTank.findUnique({
      where: { id: params.id },
    });

    if (!tank) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Storage tank not found', undefined, 404);
    }

    const hasAccess = await canAccessStation(user.id, tank.stationId);
    if (!hasAccess) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Cannot access this tank', undefined, 403);
    }

    // Delete existing calibration points
    await prisma.tankCalibrationPoint.deleteMany({
      where: { tankId: params.id },
    });

    // Create new calibration points
    const calibrationPoints = await prisma.$transaction(
      validated.points.map((point) =>
        prisma.tankCalibrationPoint.create({
          data: {
            tankId: params.id,
            stationId: tank.stationId,
            dipCm: point.dipCm,
            volumeLiters: point.volumeLiters,
          },
        })
      )
    );

    return successResponse(
      { count: calibrationPoints.length, points: calibrationPoints },
      'Calibration points imported successfully',
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * GET /api/tanks/[id]/calibration
 * Get calibration points for a tank
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();

    const tank = await prisma.storageTank.findUnique({
      where: { id: params.id },
    });

    if (!tank) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Storage tank not found', undefined, 404);
    }

    const hasAccess = await canAccessStation(user.id, tank.stationId);
    if (!hasAccess) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Cannot access this tank', undefined, 403);
    }

    const calibrationPoints = await prisma.tankCalibrationPoint.findMany({
      where: { tankId: params.id },
      orderBy: { dipCm: 'asc' },
    });

    return successResponse(calibrationPoints);
  } catch (error) {
    return handleApiError(error);
  }
}
