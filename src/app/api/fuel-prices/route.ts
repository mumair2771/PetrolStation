import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError, ErrorCodes } from '@/lib/api-response';
import { requireAuth, requireRole, validateStationAccess } from '@/lib/session';
import { createFuelPriceSchema } from '@/lib/validations';

/**
 * GET /api/fuel-prices
 * List fuel prices for a station
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const stationId = searchParams.get('stationId');
    const fuelTypeId = searchParams.get('fuelTypeId');
    const current = searchParams.get('current') === 'true';

    const validatedStationId = await validateStationAccess(user, stationId || undefined);

    if (current) {
      // Get current prices (latest effective price for each fuel type)
      const fuelTypes = await prisma.fuelType.findMany({
        where: {
          organizationId: user.organizationId,
          isActive: true,
          ...(fuelTypeId && { id: fuelTypeId }),
        },
      });

      const currentPrices = await Promise.all(
        fuelTypes.map(async (fuelType: { id: string; name: string }) => {
          const price = await prisma.fuelPrice.findFirst({
            where: {
              stationId: validatedStationId,
              fuelTypeId: fuelType.id,
              effectiveAt: {
                lte: new Date(),
              },
            },
            orderBy: {
              effectiveAt: 'desc',
            },
            include: {
              fuelType: true,
            },
          });

          return price;
        })
      );

      return successResponse(currentPrices.filter(Boolean));
    }

    // Get all price history
    const prices = await prisma.fuelPrice.findMany({
      where: {
        stationId: validatedStationId,
        ...(fuelTypeId && { fuelTypeId }),
      },
      include: {
        fuelType: true,
      },
      orderBy: {
        effectiveAt: 'desc',
      },
    });

    return successResponse(prices);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/fuel-prices
 * Create a new fuel price
 * Requires: OWNER or MANAGER role
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    requireRole(user, ['OWNER', 'MANAGER']);

    const body = await request.json();
    const { stationId, ...data } = body;
    
    const validatedStationId = await validateStationAccess(user, stationId || user.stationId);
    const validated = createFuelPriceSchema.parse(data);

    // Validate fuel type exists in organization
    const fuelType = await prisma.fuelType.findFirst({
      where: {
        id: validated.fuelTypeId,
        organizationId: user.organizationId,
      },
    });

    if (!fuelType) {
      return errorResponse(
        ErrorCodes.NOT_FOUND,
        'Fuel type not found',
        { field: 'fuelTypeId' },
        404
      );
    }

    // Validate effective date is not in the past (allow current time)
    const effectiveAt = new Date(validated.effectiveAt);
    const now = new Date();
    if (effectiveAt < new Date(now.getTime() - 60000)) { // Allow 1 minute grace period
      return errorResponse(
        ErrorCodes.INVALID_INPUT,
        'Effective date cannot be in the past',
        { field: 'effectiveAt' },
        400
      );
    }

    const price = await prisma.fuelPrice.create({
      data: {
        ...validated,
        stationId: validatedStationId,
        createdBy: user.id,
      },
      include: {
        fuelType: true,
      },
    });

    return successResponse(price, 'Fuel price created successfully', 201);
  } catch (error) {
    return handleApiError(error);
  }
}
