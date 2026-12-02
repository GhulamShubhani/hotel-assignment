import { NextFunction, Request, Response } from 'express';
import { getHotels } from '../services/hotel.service';
import { ApiSuccessResponse, HotelOffer } from '../types/hotel.types';
import { hotelQuerySchema } from '../validators/hotel.validator';

export async function getHotelsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = hotelQuerySchema.parse(req.query);
    const hotels = await getHotels(query.city, {
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
    });

    const response: ApiSuccessResponse<HotelOffer[]> = {
      message: 'Hotels retrieved successfully',
      data: hotels,
    };

    res.status(200).json(response);
  } catch (error) {
    next(error);
  }
}
