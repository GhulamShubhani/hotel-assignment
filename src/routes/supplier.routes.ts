import { Router, Request, Response, NextFunction } from 'express';
import { getSupplierAHotels, getSupplierBHotels } from '../services/supplier.service';
import { supplierQuerySchema } from '../validators/hotel.validator';

const supplierRoutes = Router();

supplierRoutes.get(
  '/supplierA/hotels',
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const { city } = supplierQuerySchema.parse(req.query);
      const hotels = getSupplierAHotels(city);
      res.status(200).json(hotels);
    } catch (error) {
      next(error);
    }
  },
);

supplierRoutes.get(
  '/supplierB/hotels',
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const { city } = supplierQuerySchema.parse(req.query);
      const hotels = getSupplierBHotels(city);
      res.status(200).json(hotels);
    } catch (error) {
      next(error);
    }
  },
);

export { supplierRoutes };
