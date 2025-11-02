import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, handleApiError, errorResponse, ErrorCodes } from '@/lib/api-response';
import { requireAuth, validateStationAccess } from '@/lib/session';
import { z } from 'zod';

const startDispensingSchema = z.object({
  nozzleId: z.string().uuid(),
  startMeterReading: z.number().positive(),
  operatorId: z.string().uuid().optional(),
  shiftId: z.string().uuid().optional(),
  customerReference: z.string().max(100).optional(),
});

const endDispensingSchema = z.object({
  logId: z.string().uuid(),
  endMeterReading: z.number().positive(),
  paymentMethod: z.enum(['CASH', 'CARD', 'JAZZCASH', 'EASYPAISA', 'BANK']).optional(),
  notes: z.string().max(500).optional(),
});

/**
 * GET /api/nozzle-dispensing
 * Get dispensing logs with filters
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const stationId = searchParams.get('stationId');
    const nozzleId = searchParams.get('nozzleId');
    const status = searchParams.get('status');
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    const validatedStationId = await validateStationAccess(user, stationId || user.stationId || undefined);

    const where: any = {
      stationId: validatedStationId,
    };

    if (nozzleId) where.nozzleId = nozzleId;
    if (status) where.status = status;
    if (from || to) {
      where.startTime = {};
      if (from) where.startTime.gte = new Date(from);
      if (to) where.startTime.lte = new Date(to);
    }

    const [logs, total] = await Promise.all([
      prisma.nozzleDispensingLog.findMany({
        where,
        include: {
          nozzle: {
            include: {
              pump: true,
            },
          },
          fuelType: true,
          shift: true,
        },
        orderBy: { startTime: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.nozzleDispensingLog.count({ where }),
    ]);

    return successResponse({
      logs,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/nozzle-dispensing
 * Start a new dispensing event
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const { stationId, ...data } = body;

    const validatedStationId = await validateStationAccess(user, stationId);
    const validated = startDispensingSchema.parse(data);

    // Get nozzle details
    const nozzle = await prisma.nozzle.findFirst({
      where: {
        id: validated.nozzleId,
        stationId: validatedStationId,
        isActive: true,
      },
      include: {
        fuelType: true,
        pump: true,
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

    // Check if nozzle is already active
    if (nozzle.currentStatus === 'ACTIVE') {
      return errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        'Nozzle is already dispensing',
        { nozzleId: validated.nozzleId },
        400
      );
    }

    // Get current fuel price
    const price = await prisma.fuelPrice.findFirst({
      where: {
        stationId: validatedStationId,
        fuelTypeId: nozzle.fuelTypeId,
        effectiveAt: { lte: new Date() },
      },
      orderBy: { effectiveAt: 'desc' },
    });

    if (!price) {
      return errorResponse(
        ErrorCodes.PRICE_NOT_FOUND,
        'No active price found for this fuel type',
        { fuelTypeId: nozzle.fuelTypeId },
        404
      );
    }

    // Create dispensing log and update nozzle status
    const result = await prisma.$transaction(async (tx: any) => {
      // Update nozzle status to ACTIVE
      await tx.nozzle.update({
        where: { id: validated.nozzleId },
        data: { currentStatus: 'ACTIVE' },
      });

      // Create dispensing log
      const log = await tx.nozzleDispensingLog.create({
        data: {
          stationId: validatedStationId,
          nozzleId: validated.nozzleId,
          pumpId: nozzle.pumpId,
          fuelTypeId: nozzle.fuelTypeId,
          shiftId: validated.shiftId || null,
          operatorId: validated.operatorId || user.id,
          startTime: new Date(),
          startMeterReading: String(validated.startMeterReading),
          pricePerLiter: price.price,
          status: 'IN_PROGRESS',
          customerReference: validated.customerReference,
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

      return log;
    });

    return successResponse(result, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PUT /api/nozzle-dispensing
 * End a dispensing event
 */
export async function PUT(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const { stationId, ...data } = body;

    const validatedStationId = await validateStationAccess(user, stationId);
    const validated = endDispensingSchema.parse(data);

    // Get the dispensing log
    const log = await prisma.nozzleDispensingLog.findFirst({
      where: {
        id: validated.logId,
        stationId: validatedStationId,
        status: 'IN_PROGRESS',
      },
    });

    if (!log) {
      return errorResponse(
        ErrorCodes.NOT_FOUND,
        'Dispensing log not found or already completed',
        { logId: validated.logId },
        404
      );
    }

    // Validate meter reading
    if (validated.endMeterReading <= Number(log.startMeterReading)) {
      return errorResponse(
        ErrorCodes.METER_NOT_MONOTONIC,
        'End meter reading must be greater than start meter reading',
        {
          startReading: log.startMeterReading,
          endReading: validated.endMeterReading,
        },
        400
      );
    }

    const litersDispensed = validated.endMeterReading - Number(log.startMeterReading);
    const totalAmount = litersDispensed * Number(log.pricePerLiter);

    // Update log and nozzle status
    const result = await prisma.$transaction(async (tx: any) => {
      // Update dispensing log
      const updatedLog = await tx.nozzleDispensingLog.update({
        where: { id: validated.logId },
        data: {
          endTime: new Date(),
          endMeterReading: validated.endMeterReading,
          litersDispensed,
          totalAmount,
          status: 'COMPLETED',
          paymentMethod: validated.paymentMethod,
          notes: validated.notes,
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

      // Update nozzle status back to IDLE
      await tx.nozzle.update({
        where: { id: log.nozzleId },
        data: { currentStatus: 'IDLE' },
      });

      return updatedLog;
    });

    return successResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}
