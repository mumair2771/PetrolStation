import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, handleApiError } from '@/lib/api-response';
import { requireAuth, validateStationAccess } from '@/lib/session';

/**
 * GET /api/nozzles/status
 * Get detailed status for each individual nozzle with today's metrics
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const stationId = searchParams.get('stationId');
    const fuelTypeId = searchParams.get('fuelTypeId');
    const pumpId = searchParams.get('pumpId');

    const validatedStationId = await validateStationAccess(user, stationId || user.stationId || undefined);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Build where clause for nozzles
    const nozzleWhere: any = {
      stationId: validatedStationId,
      isActive: true,
    };

    if (fuelTypeId) nozzleWhere.fuelTypeId = fuelTypeId;
    if (pumpId) nozzleWhere.pumpId = pumpId;

    // Get all nozzles with their relations
    const nozzles = await prisma.nozzle.findMany({
      where: nozzleWhere,
      include: {
        pump: true,
        fuelType: true,
        tank: true,
      },
      orderBy: [
        { pump: { pumpNumber: 'asc' } },
        { nozzleNumber: 'asc' },
      ],
    });

    // Get today's dispensing logs for all nozzles
    const todayLogs = await prisma.nozzleDispensingLog.findMany({
      where: {
        stationId: validatedStationId,
        startTime: { gte: today },
        status: 'COMPLETED',
      },
    });

    // Get active (in-progress) logs
    const activeLogs = await prisma.nozzleDispensingLog.findMany({
      where: {
        stationId: validatedStationId,
        status: 'IN_PROGRESS',
      },
      orderBy: { startTime: 'desc' },
    });

    // Get last completed log for each nozzle
    const lastLogsPromises = nozzles.map(nozzle =>
      prisma.nozzleDispensingLog.findFirst({
        where: {
          nozzleId: nozzle.id,
          status: 'COMPLETED',
        },
        orderBy: { endTime: 'desc' },
      })
    );

    const lastLogs = await Promise.all(lastLogsPromises);

    // Build per-nozzle metrics
    const nozzleMetrics = nozzles.map((nozzle, index) => {
      // Filter today's logs for this nozzle
      const nozzleTodayLogs = todayLogs.filter(log => log.nozzleId === nozzle.id);
      
      // Check if this nozzle has an active dispensing
      const activeLog = activeLogs.find(log => log.nozzleId === nozzle.id);
      
      // Get last completed log
      const lastLog = lastLogs[index];

      // Calculate metrics
      const totalLitersToday = nozzleTodayLogs.reduce(
        (sum, log) => sum + Number(log.litersDispensed || 0),
        0
      );
      
      const totalSalesToday = nozzleTodayLogs.reduce(
        (sum, log) => sum + Number(log.totalAmount || 0),
        0
      );
      
      const transactionCountToday = nozzleTodayLogs.length;

      // Determine status - default to IDLE if not set
      let status: 'IDLE' | 'ACTIVE' | 'ERROR' | 'DISCONNECTED' = 'IDLE';
      if (activeLog) {
        status = 'ACTIVE';
      } else if (nozzle.currentStatus) {
        status = nozzle.currentStatus as 'IDLE' | 'ACTIVE' | 'ERROR' | 'DISCONNECTED';
      }

      return {
        id: nozzle.id,
        nozzleNumber: nozzle.nozzleNumber,
        pumpId: nozzle.pumpId,
        pumpNumber: nozzle.pump.pumpNumber,
        pumpLocation: nozzle.pump.location,
        fuelTypeId: nozzle.fuelTypeId,
        fuelTypeName: nozzle.fuelType.name,
        fuelTypeCode: nozzle.fuelType.code,
        tankId: nozzle.tankId,
        tankNumber: nozzle.tank.tankNumber,
        status,
        isActive: nozzle.isActive,
        lastCalibrationDate: nozzle.lastCalibrationDate,
        metrics: {
          totalLitersToday,
          totalSalesToday,
          transactionCountToday,
          lastDispenseTime: lastLog?.endTime || null,
          activeDispensing: activeLog ? {
            id: activeLog.id,
            startTime: activeLog.startTime,
            startMeterReading: activeLog.startMeterReading,
            pricePerLiter: activeLog.pricePerLiter,
          } : null,
        },
      };
    });

    // Calculate overall summary
    const summary = {
      totalNozzles: nozzles.length,
      activeCount: nozzleMetrics.filter(n => n.status === 'ACTIVE').length,
      idleCount: nozzleMetrics.filter(n => n.status === 'IDLE').length,
      errorCount: nozzleMetrics.filter(n => n.status === 'ERROR').length,
      disconnectedCount: nozzleMetrics.filter(n => n.status === 'DISCONNECTED').length,
      totalLitersToday: nozzleMetrics.reduce((sum, n) => sum + n.metrics.totalLitersToday, 0),
      totalSalesToday: nozzleMetrics.reduce((sum, n) => sum + n.metrics.totalSalesToday, 0),
      totalTransactionsToday: nozzleMetrics.reduce((sum, n) => sum + n.metrics.transactionCountToday, 0),
    };

    return successResponse({
      nozzles: nozzleMetrics,
      summary,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
