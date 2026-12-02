import { AppError } from '../middlewares/error.middleware';
import { runHotelAggregationWorkflow } from '../temporal/client';
import { HotelOffer, PriceFilter } from '../types/hotel.types';
import { logger } from '../utils/logger';
import { getHotelsFromRedis, hasCachedHotels, saveHotelsToRedis } from './redis-hotel.service';

async function ensureHotelsCached(city: string): Promise<void> {
  const cityKey = city.toLowerCase();

  if (await hasCachedHotels(cityKey)) {
    logger.info('Using cached hotel aggregation', { city: cityKey });
    return;
  }

  logger.info('Cache miss — starting Temporal hotel aggregation', { city: cityKey });

  try {
    const offers = await runHotelAggregationWorkflow(cityKey);
    await saveHotelsToRedis(cityKey, offers);
  } catch (error) {
    logger.error('Hotel aggregation workflow failed', {
      city: cityKey,
      error: error instanceof Error ? error.message : String(error),
    });
    throw new AppError(502, 'Failed to aggregate hotel offers');
  }
}

export async function getHotels(city: string, filter: PriceFilter = {}): Promise<HotelOffer[]> {
  await ensureHotelsCached(city);

  const hotels = await getHotelsFromRedis(city, filter);
  if (hotels === null) {
    throw new AppError(503, 'Hotel cache unavailable after aggregation');
  }

  return hotels;
}
