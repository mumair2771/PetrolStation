import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export type ApiSuccessResponse<T = any> = {
  success: true;
  data: T;
  message?: string;
};

export type ApiErrorResponse = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
};

export type ApiResponse<T = any> = ApiSuccessResponse<T> | ApiErrorResponse;

/**
 * Standard success response
 */
export function successResponse<T>(data: T, message = 'OK', status = 200): NextResponse<ApiSuccessResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
      message,
    },
    { status }
  );
}

/**
 * Standard error response
 */
export function errorResponse(
  code: string,
  message: string,
  details?: any,
  status = 400
): NextResponse<ApiErrorResponse> {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        details,
      },
    },
    { status }
  );
}

/**
 * Handle Zod validation errors
 */
export function validationErrorResponse(error: ZodError): NextResponse<ApiErrorResponse> {
  return errorResponse(
    'VALIDATION_ERROR',
    'Validation failed',
    error.errors.map((e) => ({
      path: e.path.join('.'),
      message: e.message,
    })),
    400
  );
}

/**
 * Common error codes
 */
export const ErrorCodes = {
  // Auth & Authorization
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  
  // Validation
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',
  
  // Business Logic
  INSUFFICIENT_STOCK: 'INSUFFICIENT_STOCK',
  PRICE_NOT_FOUND: 'PRICE_NOT_FOUND',
  SHIFT_ALREADY_OPEN: 'SHIFT_ALREADY_OPEN',
  SHIFT_NOT_FOUND: 'SHIFT_NOT_FOUND',
  CAPACITY_EXCEEDED: 'CAPACITY_EXCEEDED',
  VARIANCE_EXCEEDED: 'VARIANCE_EXCEEDED',
  METER_NOT_MONOTONIC: 'METER_NOT_MONOTONIC',
  
  // Resources
  NOT_FOUND: 'NOT_FOUND',
  ALREADY_EXISTS: 'ALREADY_EXISTS',
  DUPLICATE_ENTRY: 'DUPLICATE_ENTRY',
  
  // Idempotency
  IDEMPOTENCY_CONFLICT: 'IDEMPOTENCY_CONFLICT',
  IDEMPOTENCY_KEY_REQUIRED: 'IDEMPOTENCY_KEY_REQUIRED',
  
  // System
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
} as const;

/**
 * Handle API errors consistently
 */
export function handleApiError(error: unknown): NextResponse<ApiErrorResponse> {
  console.error('API Error:', error);

  if (error instanceof ZodError) {
    return validationErrorResponse(error);
  }

  if (error instanceof Error) {
    // Check for Prisma errors
    if ('code' in error) {
      const prismaError = error as any;
      
      // Unique constraint violation
      if (prismaError.code === 'P2002') {
        return errorResponse(
          ErrorCodes.DUPLICATE_ENTRY,
          'A record with this value already exists',
          { fields: prismaError.meta?.target },
          409
        );
      }
      
      // Foreign key constraint violation
      if (prismaError.code === 'P2003') {
        return errorResponse(
          ErrorCodes.INVALID_INPUT,
          'Referenced record does not exist',
          { field: prismaError.meta?.field_name },
          400
        );
      }
      
      // Record not found
      if (prismaError.code === 'P2025') {
        return errorResponse(
          ErrorCodes.NOT_FOUND,
          'Record not found',
          undefined,
          404
        );
      }
    }

    return errorResponse(
      ErrorCodes.INTERNAL_ERROR,
      error.message || 'An unexpected error occurred',
      undefined,
      500
    );
  }

  return errorResponse(
    ErrorCodes.INTERNAL_ERROR,
    'An unexpected error occurred',
    undefined,
    500
  );
}
