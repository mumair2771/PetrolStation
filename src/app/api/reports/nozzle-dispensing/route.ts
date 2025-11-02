import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, handleApiError } from '@/lib/api-response';
import { requireAuth, validateStationAccess } from '@/lib/session';

/**
 * GET /api/reports/nozzle-dispensing
 * Generate nozzle dispensing report with aggregations
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const stationId = searchParams.get('stationId');
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    if (!from || !to) {
      return successResponse({
        totalLiters: 0,
        totalRevenue: 0,
        transactionCount: 0,
        byNozzle: [],
        byFuelType: [],
        byPaymentMethod: [],
        byHour: [],
        averageTransaction: 0,
      });
    }

    const validatedStationId = await validateStationAccess(user, stationId || user.stationId);

    const fromDate = new Date(from);
    fromDate.setHours(0, 0, 0, 0);
    
    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);

    // Get all completed dispensing logs in date range
    const logs = await prisma.nozzleDispensingLog.findMany({
      where: {
        stationId: validatedStationId,
        startTime: {
          gte: fromDate,
          lte: toDate,
        },
        status: 'COMPLETED',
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

    // Calculate totals
    const totalLiters = logs.reduce((sum, log) => sum + Number(log.litersDispensed || 0), 0);
    const totalRevenue = logs.reduce((sum, log) => sum + Number(log.totalAmount || 0), 0);
    const transactionCount = logs.length;
    const averageTransaction = transactionCount > 0 ? totalRevenue / transactionCount : 0;

    // Group by nozzle
    const byNozzleMap = new Map<string, { 
      nozzleNumber: string; 
      pumpNumber: string;
      liters: number; 
      revenue: number; 
      count: number;
      averageLiters: number;
    }>();
    
    logs.forEach((log) => {
      const key = log.nozzleId;
      const existing = byNozzleMap.get(key) || { 
        nozzleNumber: log.nozzle.nozzleNumber,
        pumpNumber: log.nozzle.pump.pumpNumber,
        liters: 0, 
        revenue: 0, 
        count: 0,
        averageLiters: 0,
      };
      const liters = Number(log.litersDispensed || 0);
      const revenue = Number(log.totalAmount || 0);
      byNozzleMap.set(key, {
        ...existing,
        liters: existing.liters + liters,
        revenue: existing.revenue + revenue,
        count: existing.count + 1,
        averageLiters: 0, // Will calculate after
      });
    });

    const byNozzle = Array.from(byNozzleMap.entries()).map(([nozzleId, data]) => ({
      nozzleId,
      ...data,
      averageLiters: data.count > 0 ? data.liters / data.count : 0,
    })).sort((a, b) => b.revenue - a.revenue);

    // Group by fuel type
    const byFuelTypeMap = new Map<string, { 
      fuelType: string; 
      liters: number; 
      revenue: number; 
      count: number;
    }>();
    
    logs.forEach((log) => {
      const fuelType = log.fuelType.name;
      const existing = byFuelTypeMap.get(fuelType) || { 
        fuelType, 
        liters: 0, 
        revenue: 0, 
        count: 0 
      };
      byFuelTypeMap.set(fuelType, {
        fuelType,
        liters: existing.liters + Number(log.litersDispensed || 0),
        revenue: existing.revenue + Number(log.totalAmount || 0),
        count: existing.count + 1,
      });
    });

    const byFuelType = Array.from(byFuelTypeMap.values())
      .sort((a, b) => b.revenue - a.revenue);

    // Group by payment method
    const byPaymentMethodMap = new Map<string, { 
      method: string; 
      amount: number; 
      count: number;
    }>();
    
    logs.forEach((log) => {
      const method = log.paymentMethod || 'UNKNOWN';
      const existing = byPaymentMethodMap.get(method) || { 
        method, 
        amount: 0, 
        count: 0 
      };
      byPaymentMethodMap.set(method, {
        method,
        amount: existing.amount + Number(log.totalAmount || 0),
        count: existing.count + 1,
      });
    });

    const byPaymentMethod = Array.from(byPaymentMethodMap.values())
      .sort((a, b) => b.amount - a.amount);

    // Group by hour of day
    const byHourMap = new Map<number, { 
      hour: number; 
      liters: number; 
      revenue: number; 
      count: number;
    }>();
    
    logs.forEach((log) => {
      const hour = new Date(log.startTime).getHours();
      const existing = byHourMap.get(hour) || { 
        hour, 
        liters: 0, 
        revenue: 0, 
        count: 0 
      };
      byHourMap.set(hour, {
        hour,
        liters: existing.liters + Number(log.litersDispensed || 0),
        revenue: existing.revenue + Number(log.totalAmount || 0),
        count: existing.count + 1,
      });
    });

    const byHour = Array.from(byHourMap.values())
      .sort((a, b) => a.hour - b.hour);

    // Daily breakdown
    const dailyMap = new Map<string, { 
      date: string; 
      liters: number; 
      revenue: number;
      count: number;
    }>();
    
    logs.forEach((log) => {
      const date = new Date(log.startTime).toISOString().split('T')[0];
      const existing = dailyMap.get(date) || { 
        date, 
        liters: 0, 
        revenue: 0,
        count: 0,
      };
      dailyMap.set(date, {
        date,
        liters: existing.liters + Number(log.litersDispensed || 0),
        revenue: existing.revenue + Number(log.totalAmount || 0),
        count: existing.count + 1,
      });
    });

    const dailyBreakdown = Array.from(dailyMap.values())
      .sort((a, b) => a.date.localeCompare(b.date));

    return successResponse({
      totalLiters,
      totalRevenue,
      transactionCount,
      averageTransaction,
      byNozzle,
      byFuelType,
      byPaymentMethod,
      byHour,
      dailyBreakdown,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
