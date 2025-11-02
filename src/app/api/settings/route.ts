import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError, ErrorCodes } from '@/lib/api-response';
import { requireAuth, requireRole, validateStationAccess } from '@/lib/session';
import { z } from 'zod';

const updateSettingsSchema = z.object({
  lowStockThresholdLiters: z.string().transform(Number),
  varianceThresholdPercent: z.string().transform(Number),
  shiftVariancePkrThreshold: z.string().transform(Number),
  businessDayStartTime: z.string(),
});

/**
 * GET /api/settings
 * Get station settings
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const stationId = searchParams.get('stationId');

    const validatedStationId = await validateStationAccess(user, stationId || user.stationId);

    const settings = await prisma.stationSettings.findUnique({
      where: { stationId: validatedStationId },
    });

    if (!settings) {
      // Return default settings if none exist
      return successResponse({
        lowStockThresholdLiters: '500',
        varianceThresholdPercent: '2.00',
        shiftVariancePkrThreshold: '500',
        businessDayStartTime: '00:00',
      });
    }

    return successResponse({
      id: settings.id,
      lowStockThresholdLiters: settings.lowStockThresholdLiters.toString(),
      varianceThresholdPercent: settings.varianceThresholdPercent.toString(),
      shiftVariancePkrThreshold: settings.shiftVariancePkrThreshold.toString(),
      businessDayStartTime: settings.businessDayStartTime,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PUT /api/settings
 * Update station settings
 * Requires: OWNER or MANAGER role
 */
export async function PUT(request: NextRequest) {
  try {
    const user = await requireAuth();
    requireRole(user, ['OWNER', 'MANAGER']);

    const body = await request.json();
    const { stationId, ...data } = body;

    const validatedStationId = await validateStationAccess(user, stationId || user.stationId);
    const validated = updateSettingsSchema.parse(data);

    // Upsert settings
    const settings = await prisma.stationSettings.upsert({
      where: { stationId: validatedStationId },
      update: {
        lowStockThresholdLiters: validated.lowStockThresholdLiters,
        varianceThresholdPercent: validated.varianceThresholdPercent,
        shiftVariancePkrThreshold: validated.shiftVariancePkrThreshold,
        businessDayStartTime: validated.businessDayStartTime,
      },
      create: {
        stationId: validatedStationId,
        lowStockThresholdLiters: validated.lowStockThresholdLiters,
        varianceThresholdPercent: validated.varianceThresholdPercent,
        shiftVariancePkrThreshold: validated.shiftVariancePkrThreshold,
        businessDayStartTime: validated.businessDayStartTime,
      },
    });

    return successResponse(
      {
        id: settings.id,
        lowStockThresholdLiters: settings.lowStockThresholdLiters.toString(),
        varianceThresholdPercent: settings.varianceThresholdPercent.toString(),
        shiftVariancePkrThreshold: settings.shiftVariancePkrThreshold.toString(),
        businessDayStartTime: settings.businessDayStartTime,
      },
      'Settings updated successfully'
    );
  } catch (error) {
    return handleApiError(error);
  }
}
