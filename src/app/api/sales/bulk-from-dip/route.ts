import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError, ErrorCodes } from '@/lib/api-response';
import { requireAuth, requireRole, validateStationAccess } from '@/lib/session';
import { getIdempotencyKey, validateIdempotencyKey } from '@/lib/idempotency';
import { resolveFuelPrice } from '@/lib/price-resolver';

/**
 * POST /api/sales/bulk-from-dip
 * Calculate and record bulk sale from dip readings
 * Uses opening and closing dip readings to determine quantity sold
 * Requires: MANAGER or OWNER role
 * Idempotency: Required
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    requireRole(user, ['MANAGER', 'OWNER']);

    // Check idempotency key
    const idempotencyKey = getIdempotencyKey(request.headers);
    if (!idempotencyKey || !validateIdempotencyKey(idempotencyKey)) {
      return errorResponse(
        ErrorCodes.IDEMPOTENCY_KEY_REQUIRED,
        'Idempotency-Key header is required and must be a valid UUID',
        undefined,
        400
      );
    }

    const body = await request.json();
    const { stationId, tankId, shiftId, date, paymentMethod = 'CASH' } = body;
    
    const validatedStationId = await validateStationAccess(user, stationId || user.stationId);

    if (!tankId || !date) {
      return errorResponse(
        ErrorCodes.INVALID_INPUT,
        'Tank ID and date are required',
        undefined,
        400
      );
    }

    // Get opening and closing dip readings for the date
    const dipReadings = await prisma.dailyDipReading.findMany({
      where: {
        tankId,
        stationId: validatedStationId,
        readingDate: new Date(date),
      },
      orderBy: {
        readingTime: 'asc',
      },
    });

    if (dipReadings.length < 2) {
      return errorResponse(
        ErrorCodes.INVALID_INPUT,
        'Both opening and closing dip readings are required for the selected date',
        undefined,
        400
      );
    }

    const openingReading = dipReadings.find((r: any) => r.readingType === 'OPENING');
    const closingReading = dipReadings.find((r: any) => r.readingType === 'CLOSING');

    if (!openingReading || !closingReading) {
      return errorResponse(
        ErrorCodes.INVALID_INPUT,
        'Both opening and closing dip readings must be recorded',
        undefined,
        400
      );
    }

    // Calculate quantity sold (opening - closing + any purchases during the day)
    const openingVolume = Number(openingReading.calculatedVolumeLiters);
    const closingVolume = Number(closingReading.calculatedVolumeLiters);

    // Get any purchases for this tank on this date
    const purchases = await prisma.fuelPurchase.findMany({
      where: {
        tankId,
        stationId: validatedStationId,
        status: 'APPROVED',
        receivedAt: {
          gte: new Date(date),
          lt: new Date(new Date(date).getTime() + 24 * 60 * 60 * 1000),
        },
      },
    });

    const totalPurchases = purchases.reduce((sum: number, p: any) => sum + Number(p.quantityReceived), 0);

    // Formula: Opening + Purchases - Closing = Sales
    const quantitySold = openingVolume + totalPurchases - closingVolume;

    if (quantitySold <= 0) {
      return errorResponse(
        ErrorCodes.INVALID_INPUT,
        `Calculated quantity sold is ${quantitySold.toFixed(2)}L. This indicates no sales or stock increase.`,
        { openingVolume, closingVolume, totalPurchases },
        400
      );
    }

    // Get tank details
    const tank = await prisma.storageTank.findUnique({
      where: { id: tankId },
      include: { fuelType: true },
    });

    if (!tank) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Tank not found', undefined, 404);
    }

    // Resolve current price
    const priceData = await resolveFuelPrice(
      validatedStationId,
      tank.fuelTypeId,
      new Date(date)
    );

    if (!priceData) {
      return errorResponse(
        ErrorCodes.PRICE_NOT_FOUND,
        'No active price found for this fuel type on the selected date',
        { fuelTypeId: tank.fuelTypeId },
        404
      );
    }

    const totalAmount = quantitySold * priceData.price;

    // Use transaction to ensure atomicity
    const result = await prisma.$transaction(async (tx: any) => {
      // Create bulk sale transaction
      const sale = await tx.salesTransaction.create({
        data: {
          stationId: validatedStationId,
          transactionAt: new Date(`${date}T23:59:59`), // End of day
          shiftId: shiftId || null,
          nozzleId: null, // Bulk sale, not from specific nozzle
          fuelTypeId: tank.fuelTypeId,
          openingMeter: 0, // Not applicable for bulk sale
          closingMeter: quantitySold, // Use quantity as closing meter
          quantitySold,
          priceId: priceData.id,
          ratePerLiterSnapshot: priceData.price,
          totalAmount,
          paymentMethod: paymentMethod || 'CASH',
          operatorId: user.id,
          paymentReference: `BULK-DIP-${date}`,
        },
        include: {
          fuelType: true,
        },
      });

      // Create stock ledger entry (negative for sale)
      await tx.stockLedger.create({
        data: {
          stationId: validatedStationId,
          tankId,
          fuelTypeId: tank.fuelTypeId,
          sourceType: 'SALE',
          sourceId: sale.id,
          quantityLiters: -quantitySold,
          unitPrice: priceData.price,
          occurredAt: new Date(`${date}T23:59:59`),
          createdBy: user.id,
        },
      });

      return sale;
    });

    return successResponse(
      {
        sale: result,
        calculation: {
          openingVolume,
          closingVolume,
          purchases: totalPurchases,
          quantitySold,
          pricePerLiter: priceData.price,
          totalAmount,
        },
      },
      'Bulk sale from dip readings recorded successfully',
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
