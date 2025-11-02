import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError, ErrorCodes } from '@/lib/api-response';
import { requireAuth, validateStationAccess } from '@/lib/session';

/**
 * GET /api/shifts
 * List shifts for a station
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const stationId = searchParams.get('stationId');
    const status = searchParams.get('status') as 'OPEN' | 'CLOSED' | null;
    const operatorId = searchParams.get('operatorId');

    const validatedStationId = await validateStationAccess(user, stationId || undefined);

    const shifts = await prisma.shift.findMany({
      where: {
        stationId: validatedStationId,
        ...(status && { status }),
        ...(operatorId && { operatorId }),
      },
      include: {
        salesTransactions: {
          select: {
            id: true,
            totalAmount: true,
            quantitySold: true,
          },
        },
        _count: {
          select: {
            salesTransactions: true,
            nozzleMeterSnapshots: true,
          },
        },
      },
      orderBy: {
        startTime: 'desc',
      },
      take: 50,
    });

    return successResponse(shifts);
  } catch (error) {
    return handleApiError(error);
  }
}
