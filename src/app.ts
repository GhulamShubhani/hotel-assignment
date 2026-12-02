import cors from 'cors';
import express from 'express';
import { errorMiddleware } from './middlewares/error.middleware';
import { notFoundMiddleware } from './middlewares/not-found.middleware';
import { healthRoutes } from './routes/health.routes';
import { hotelRoutes } from './routes/hotel.routes';
import { supplierRoutes } from './routes/supplier.routes';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/', (_req, res) => {
    res.status(200).json({
      message: 'Hotel Offer Orchestrator API',
      docs: '/health, /api/hotels, /supplierA/hotels, /supplierB/hotels',
    });
  });

  app.use('/health', healthRoutes);
  app.use('/api/hotels', hotelRoutes);
  app.use(supplierRoutes);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
