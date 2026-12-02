import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { logger } from '../utils/logger';
import { ApiErrorResponse } from '../types/hotel.types';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly errors?: string[],
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    const response: ApiErrorResponse = {
      message: 'Validation failed',
      errors: err.errors.map((issue) => issue.message),
    };
    res.status(400).json(response);
    return;
  }

  if (err instanceof AppError) {
    const response: ApiErrorResponse = {
      message: err.message,
      errors: err.errors,
    };
    res.status(err.statusCode).json(response);
    return;
  }

  const message = err instanceof Error ? err.message : 'Unexpected server error';
  logger.error('Unhandled error', { error: message });

  const response: ApiErrorResponse = {
    message: 'Internal server error',
  };
  res.status(500).json(response);
}
