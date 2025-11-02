import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError, ErrorCodes } from '@/lib/api-response';
import { requireAuth, requireRole, validateStationAccess } from '@/lib/session';
import { createSaleSchema } from '@/lib/validations';
import { getIdempotencyKey, validateIdempotencyKey } from '@/lib/idempotency';
import { resolveFuelPrice, getCurrentStock } from '@/lib/price-resolver';

/**
 * GET /api/sales
 * List sales transactions
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const stationId = searchParams.get('stationId');
    const shiftId = searchParams.get('shiftId');
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    const validatedStationId = await validateStationAccess(user, stationId || undefined);

    const sales = await prisma.salesTransaction.findMany({
      where: {
        stationId: validatedStationId,
        ...(shiftId && { shiftId }),
        ...(from && to && {
          transactionAt: {
            gte: new Date(from),
            lte: new Date(to),
          },
        }),
      },
      include: {
        nozzle: {
          include: {
            pump: true,
            tank: true,
          },
        },
        fuelType: true,
        shift: {
          select: {
            shiftType: true,
            operatorId: true,
          },
        },
      },
      orderBy: {
        transactionAt: 'desc',
      },
      take: 100,
    });

    return successResponse(sales);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/sales
 * Create a new sale transaction
 * Requires: OPERATOR, MANAGER, or OWNER role
 * Idempotency: Required
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    requireRole(user, ['OPERATOR', 'MANAGER', 'OWNER']);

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
    const { stationId, transactionTime, ...data } = body;
    
    const validatedStationId = await validateStationAccess(user, stationId);
    const validated = createSaleSchema.parse(data);
    
    // Use custom transaction time if provided (for non-shift sales)
    let transactionAt = new Date();
    if (transactionTime && !validated.shiftId) {
      const [hours, minutes] = transactionTime.split(':');
      transactionAt.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    }

    // Calculate quantity sold
    const quantitySold = Number(validated.closingMeter) - Number(validated.openingMeter);

    if (quantitySold <= 0) {
      return errorResponse(
        ErrorCodes.METER_NOT_MONOTONIC,
        'Closing meter must be greater than opening meter',
        undefined,
        400
      );
    }

    // Get nozzle and validate
    const nozzle = await prisma.nozzle.findFirst({
      where: {
        id: validated.nozzleId,
        stationId: validatedStationId,
        isActive: true,
      },
      include: {
        tank: true,
        fuelType: true,
      },
    });

    if (!nozzle) {
      return errorResponse(
        ErrorCodes.NOT_FOUND,
        'Nozzle not found or inactive',
        { field: 'nozzleId' },
        404
      );
    }

    // Validate shift if provided
    let shift = null;
    if (validated.shiftId) {
      shift = await prisma.shift.findFirst({
        where: {
          id: validated.shiftId,
          stationId: validatedStationId,
          status: 'OPEN',
        },
      });

      if (!shift) {
        return errorResponse(
          ErrorCodes.SHIFT_NOT_FOUND,
          'Shift not found or already closed',
          { field: 'shiftId' },
          404
        );
      }
    }

    // Check current stock
    const currentStock = await getCurrentStock(nozzle.tankId);
    if (currentStock < quantitySold) {
      return errorResponse(
        ErrorCodes.INSUFFICIENT_STOCK,
        'Insufficient stock in tank',
        {
          available: currentStock,
          required: quantitySold,
          tankId: nozzle.tankId,
        },
        400
      );
    }

    // Resolve current price
    const priceData = await resolveFuelPrice(
      validatedStationId,
      validated.fuelTypeId,
      new Date()
    );

    if (!priceData) {
      return errorResponse(
        ErrorCodes.PRICE_NOT_FOUND,
        'No active price found for this fuel type',
        { fuelTypeId: validated.fuelTypeId },
        404
      );
    }

    const totalAmount = quantitySold * priceData.price;

    // Use transaction to ensure atomicity
    const result = await prisma.$transaction(async (tx: any) => {
      // Create sale transaction
      const sale = await tx.salesTransaction.create({
        data: {
          stationId: validatedStationId,
          transactionAt: transactionAt,
          shiftId: validated.shiftId || null,
          nozzleId: validated.nozzleId,
          fuelTypeId: validated.fuelTypeId,
          openingMeter: validated.openingMeter,
          closingMeter: validated.closingMeter,
          quantitySold,
          priceId: priceData.id,
          ratePerLiterSnapshot: priceData.price,
          totalAmount,
          paymentMethod: validated.paymentMethod,
          paymentReference: validated.paymentReference,
          operatorId: validated.operatorId || user.id,
        },
        include: {
          nozzle: {
            include: {
              pump: true,
              tank: true,
            },
          },
          fuelType: true,
          shift: true,
        },
      });

      // Create stock ledger entry (negative for sale)
      await tx.stockLedger.create({
        data: {
          stationId: validatedStationId,
          tankId: nozzle.tankId,
          fuelTypeId: validated.fuelTypeId,
          sourceType: 'SALE',
          sourceId: sale.id,
          quantityLiters: -quantitySold,
          unitPrice: priceData.price,
          occurredAt: new Date(),
          createdBy: user.id,
        },
      });

      // Create meter snapshots
      await tx.nozzleMeterSnapshot.createMany({
        data: [
          {
            stationId: validatedStationId,
            nozzleId: validated.nozzleId,
            shiftId: validated.shiftId,
            readingType: 'OPENING',
            meterReading: validated.openingMeter,
            recordedAt: new Date(),
            recordedBy: validated.operatorId,
          },
          {
            stationId: validatedStationId,
            nozzleId: validated.nozzleId,
            shiftId: validated.shiftId,
            readingType: 'CLOSING',
            meterReading: validated.closingMeter,
            recordedAt: new Date(),
            recordedBy: validated.operatorId,
          },
        ],
      });

      return sale;
    });

    return successResponse(result, 'Sale recorded successfully', 201);
  } catch (error) {
    return handleApiError(error);
  }
}
