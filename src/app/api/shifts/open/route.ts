import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError, ErrorCodes } from '@/lib/api-response';
import { requireAuth, requireRole, validateStationAccess } from '@/lib/session';
import { openShiftSchema } from '@/lib/validations';
import { getIdempotencyKey, validateIdempotencyKey } from '@/lib/idempotency';

/**
 * POST /api/shifts/open
 * Open a new shift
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
    const { stationId, ...data } = body;
    
    const validatedStationId = await validateStationAccess(user, stationId);
    const validated = openShiftSchema.parse(data);

    // Check if operator already has an open shift at this station
    const existingOpenShift = await prisma.shift.findFirst({
      where: {
        operatorId: validated.operatorId,
        stationId: validatedStationId,
        status: 'OPEN',
      },
    });

    if (existingOpenShift) {
      return errorResponse(
        ErrorCodes.SHIFT_ALREADY_OPEN,
        'Operator already has an open shift at this station',
        { shiftId: existingOpenShift.id },
        409
      );
    }

    // Validate operator belongs to station
    const operator = await prisma.user.findFirst({
      where: {
        id: validated.operatorId,
        organizationId: user.organizationId,
        isActive: true,
      },
    });

    if (!operator) {
      return errorResponse(
        ErrorCodes.NOT_FOUND,
        'Operator not found or inactive',
        { field: 'operatorId' },
        404
      );
    }

    // Create shift
    const shift = await prisma.shift.create({
      data: {
        stationId: validatedStationId,
        shiftDate: new Date(validated.shiftDate),
        shiftType: validated.shiftType,
        startTime: new Date(),
        operatorId: validated.operatorId,
        supervisorId: validated.supervisorId,
        openingCash: validated.openingCash,
        status: 'OPEN',
        notes: validated.notes,
      },
    });

    return successResponse(shift, 'Shift opened successfully', 201);
  } catch (error) {
    return handleApiError(error);
  }
}
