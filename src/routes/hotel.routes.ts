import { Router } from 'express';
import { getHotelsHandler } from '../controllers/hotel.controller';

const hotelRoutes = Router();

hotelRoutes.get('/', getHotelsHandler);

export { hotelRoutes };
