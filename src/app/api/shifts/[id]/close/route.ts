import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError, ErrorCodes } from '@/lib/api-response';
import { requireAuth, requireRole, canAccessStation } from '@/lib/session';
import { closeShiftSchema } from '@/lib/validations';
import { getIdempotencyKey, validateIdempotencyKey } from '@/lib/idempotency';

/**
 * POST /api/shifts/[id]/close
 * Close an open shift
 * Requires: OPERATOR, MANAGER, or OWNER role
 * Idempotency: Required
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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
    const validated = closeShiftSchema.parse(body);

    // Get shift and validate
    const shift = await prisma.shift.findUnique({
      where: { id: params.id },
      include: {
        salesTransactions: {
          select: {
            totalAmount: true,
            paymentMethod: true,
          },
        },
      },
    });

    if (!shift) {
      return errorResponse(ErrorCodes.NOT_FOUND, 'Shift not found', undefined, 404);
    }

    // Check station access
    const hasAccess = await canAccessStation(user.id, shift.stationId);
    if (!hasAccess) {
      return errorResponse(ErrorCodes.FORBIDDEN, 'Cannot access this shift', undefined, 403);
    }

    // Check if shift is already closed
    if (shift.status === 'CLOSED') {
      return errorResponse(
        ErrorCodes.INVALID_INPUT,
        'Shift is already closed',
        undefined,
        400
      );
    }

    // Calculate expected cash from sales
    const cashSales = shift.salesTransactions
      .filter((sale) => sale.paymentMethod === 'CASH')
      .reduce((sum, sale) => sum + Number(sale.totalAmount), 0);

    const expectedCash = Number(shift.openingCash) + cashSales;
    const cashVariance = Number(validated.closingCash) - expectedCash;

    // Get station settings for variance threshold
    const stationSettings = await prisma.stationSettings.findUnique({
      where: { stationId: shift.stationId },
    });

    const varianceThreshold = stationSettings
      ? Number(stationSettings.shiftVariancePkrThreshold)
      : 500;

    // Use transaction to ensure atomicity
    const updatedShift = await prisma.$transaction(async (tx) => {
      // Close the shift
      const closed = await tx.shift.update({
        where: { id: params.id },
        data: {
          status: 'CLOSED',
          endTime: new Date(),
          closingCash: validated.closingCash,
          expectedCash,
          cashVariance,
          notes: validated.notes
            ? `${shift.notes || ''}\n\nClosing Notes: ${validated.notes}`.trim()
            : shift.notes,
          closedAt: new Date(),
        },
        include: {
          salesTransactions: {
            select: {
              id: true,
              totalAmount: true,
              quantitySold: true,
              fuelType: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      });

      // Create notification if variance exceeds threshold
      if (Math.abs(cashVariance) > varianceThreshold) {
        await tx.notification.create({
          data: {
            stationId: shift.stationId,
            userId: shift.supervisorId || undefined,
            notificationType: 'SHIFT_VARIANCE',
            title: 'High Cash Variance Detected',
            message: `Shift ${shift.id} closed with variance of PKR ${cashVariance.toFixed(2)}`,
            priority: 'HIGH',
            actionUrl: `/dashboard/shifts/${shift.id}`,
          },
        });
      }

      return closed;
    });

    return successResponse(
      {
        shift: updatedShift,
        summary: {
          totalSales: shift.salesTransactions.length,
          totalRevenue: shift.salesTransactions.reduce(
            (sum, sale) => sum + Number(sale.totalAmount),
            0
          ),
          openingCash: Number(shift.openingCash),
          closingCash: Number(validated.closingCash),
          expectedCash,
          cashVariance,
          varianceExceeded: Math.abs(cashVariance) > varianceThreshold,
        },
      },
      'Shift closed successfully'
    );
  } catch (error) {
    return handleApiError(error);
  }
}
