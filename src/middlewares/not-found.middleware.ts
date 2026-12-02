import { Request, Response } from 'express';
import { ApiErrorResponse } from '../types/hotel.types';

export function notFoundMiddleware(_req: Request, res: Response): void {
  const response: ApiErrorResponse = {
    message: 'Route not found',
  };
  res.status(404).json(response);
}
