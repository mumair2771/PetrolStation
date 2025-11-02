import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, handleApiError } from '@/lib/api-response';
import { requireAuth, validateStationAccess } from '@/lib/session';

/**
 * GET /api/nozzle-dispensing/summary
 * Get nozzle status summary for dashboard
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const stationId = searchParams.get('stationId');

    const validatedStationId = await validateStationAccess(user, stationId || user.stationId);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get all nozzles with their current status
    const nozzles = await prisma.nozzle.findMany({
      where: {
        stationId: validatedStationId,
        isActive: true,
      },
      include: {
        pump: true,
        fuelType: true,
      },
    });

    // Get today's dispensing logs
    const todayLogs = await prisma.nozzleDispensingLog.findMany({
      where: {
        stationId: validatedStationId,
        startTime: { gte: today },
        status: 'COMPLETED',
      },
    });

    // Calculate totals
    const totalLitersToday = todayLogs.reduce((sum, log) => sum + Number(log.litersDispensed || 0), 0);
    const totalSalesToday = todayLogs.reduce((sum, log) => sum + Number(log.totalAmount || 0), 0);

    // Count nozzles by status
    const statusCounts = {
      total: nozzles.length,
      active: nozzles.filter(n => n.currentStatus === 'ACTIVE').length,
      idle: nozzles.filter(n => n.currentStatus === 'IDLE').length,
      error: nozzles.filter(n => n.currentStatus === 'ERROR').length,
      disconnected: nozzles.filter(n => n.currentStatus === 'DISCONNECTED').length,
    };

    // Get active dispensing logs
    const activeDispensingLogs = await prisma.nozzleDispensingLog.findMany({
      where: {
        stationId: validatedStationId,
        status: 'IN_PROGRESS',
      },
      include: {
        nozzle: {
          include: {
            pump: true,
          },
        },
        fuelType: true,
      },
    });

    return successResponse({
      nozzles: nozzles.map(n => ({
        id: n.id,
        nozzleNumber: n.nozzleNumber,
        pumpNumber: n.pump.pumpNumber,
        fuelType: n.fuelType.name,
        status: n.currentStatus,
      })),
      statusCounts,
      todayStats: {
        totalLiters: totalLitersToday,
        totalSales: totalSalesToday,
        transactionCount: todayLogs.length,
      },
      activeDispensingLogs,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
