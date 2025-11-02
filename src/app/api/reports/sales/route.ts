import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, handleApiError } from '@/lib/api-response';
import { requireAuth, validateStationAccess } from '@/lib/session';

/**
 * GET /api/reports/sales
 * Generate sales report for a date range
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
        totalRevenue: 0,
        totalVolume: 0,
        transactionCount: 0,
        byFuelType: [],
        byPaymentMethod: [],
      });
    }

    const validatedStationId = await validateStationAccess(user, stationId || user.stationId);

    const fromDate = new Date(from);
    fromDate.setHours(0, 0, 0, 0);
    
    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);

    // Get all sales in date range
    const sales = await prisma.salesTransaction.findMany({
      where: {
        stationId: validatedStationId,
        transactionAt: {
          gte: fromDate,
          lte: toDate,
        },
      },
      include: {
        fuelType: true,
      },
    });

    // Calculate totals
    const totalRevenue = sales.reduce((sum, sale) => sum + Number(sale.totalAmount), 0);
    const totalVolume = sales.reduce((sum, sale) => sum + Number(sale.quantitySold), 0);
    const transactionCount = sales.length;

    // Group by fuel type
    const byFuelTypeMap = new Map<string, { revenue: number; volume: number; count: number }>();
    sales.forEach((sale) => {
      const fuelType = sale.fuelType.name;
      const existing = byFuelTypeMap.get(fuelType) || { revenue: 0, volume: 0, count: 0 };
      byFuelTypeMap.set(fuelType, {
        revenue: existing.revenue + Number(sale.totalAmount),
        volume: existing.volume + Number(sale.quantitySold),
        count: existing.count + 1,
      });
    });

    const byFuelType = Array.from(byFuelTypeMap.entries()).map(([fuelType, data]) => ({
      fuelType,
      ...data,
    }));

    // Group by payment method
    const byPaymentMethodMap = new Map<string, { amount: number; count: number }>();
    sales.forEach((sale) => {
      const method = sale.paymentMethod;
      const existing = byPaymentMethodMap.get(method) || { amount: 0, count: 0 };
      byPaymentMethodMap.set(method, {
        amount: existing.amount + Number(sale.totalAmount),
        count: existing.count + 1,
      });
    });

    const byPaymentMethod = Array.from(byPaymentMethodMap.entries()).map(([method, data]) => ({
      method,
      ...data,
    }));

    // Daily breakdown
    const dailyMap = new Map<string, { revenue: number; volume: number }>();
    sales.forEach((sale) => {
      const date = new Date(sale.transactionAt).toISOString().split('T')[0];
      const existing = dailyMap.get(date) || { revenue: 0, volume: 0 };
      dailyMap.set(date, {
        revenue: existing.revenue + Number(sale.totalAmount),
        volume: existing.volume + Number(sale.quantitySold),
      });
    });

    const dailyBreakdown = Array.from(dailyMap.entries())
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return successResponse({
      totalRevenue,
      totalVolume,
      transactionCount,
      byFuelType,
      byPaymentMethod,
      dailyBreakdown,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
