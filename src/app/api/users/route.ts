import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, handleApiError } from '@/lib/api-response';
import { requireAuth } from '@/lib/session';

/**
 * GET /api/users
 * List users in the organization
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();

    const users = await prisma.user.findMany({
      where: {
        organizationId: user.organizationId,
        isActive: true,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
      },
      orderBy: {
        fullName: 'asc',
      },
    });

    return successResponse(users);
  } catch (error) {
    return handleApiError(error);
  }
}
