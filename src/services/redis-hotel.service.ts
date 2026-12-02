import { env } from '../config/env';
import { getRedisClient } from '../config/redis';
import { AppError } from '../middlewares/error.middleware';
import { HotelOffer, PriceFilter } from '../types/hotel.types';
import { logger } from '../utils/logger';
import { normalizeHotelName } from '../utils/normalize-hotel-name';

function dataKey(city: string): string {
  return `hotels:${city.toLowerCase()}:data`;
}

function pricesKey(city: string): string {
  return `hotels:${city.toLowerCase()}:prices`;
}

function readyKey(city: string): string {
  return `hotels:${city.toLowerCase()}:ready`;
}

export async function hasCachedHotels(city: string): Promise<boolean> {
  const redis = getRedisClient();
  const exists = await redis.exists(readyKey(city));
  return exists === 1;
}

export async function saveHotelsToRedis(city: string, hotels: HotelOffer[]): Promise<void> {
  const redis = getRedisClient();
  const cityKey = city.toLowerCase();
  const hashKey = dataKey(cityKey);
  const zsetKey = pricesKey(cityKey);
  const markerKey = readyKey(cityKey);
  const ttl = env.REDIS_TTL_SECONDS;

  const pipeline = redis.multi();
  pipeline.del(hashKey, zsetKey, markerKey);

  for (const hotel of hotels) {
    const member = normalizeHotelName(hotel.name);
    pipeline.hset(hashKey, member, JSON.stringify(hotel));
    pipeline.zadd(zsetKey, hotel.price, member);
  }

  pipeline.set(markerKey, '1', 'EX', ttl);
  pipeline.expire(hashKey, ttl);
  pipeline.expire(zsetKey, ttl);

  const results = await pipeline.exec();
  if (!results) {
    throw new AppError(503, 'Failed to save hotels to Redis');
  }

  for (const [error] of results) {
    if (error) {
      logger.error('Redis pipeline command failed while saving hotels', {
        city: cityKey,
        error: error.message,
      });
      throw new AppError(503, 'Failed to save hotels to Redis');
    }
  }

  logger.info('Saved hotels to Redis', {
    city: cityKey,
    count: hotels.length,
    ttlSeconds: ttl,
  });
}

export async function getHotelsFromRedis(
  city: string,
  filter: PriceFilter = {},
): Promise<HotelOffer[] | null> {
  const redis = getRedisClient();
  const cityKey = city.toLowerCase();

  if (!(await hasCachedHotels(cityKey))) {
    return null;
  }

  const hashKey = dataKey(cityKey);
  const zsetKey = pricesKey(cityKey);
  const min = filter.minPrice ?? '-inf';
  const max = filter.maxPrice ?? '+inf';

  // Price filtering is performed inside Redis with a sorted-set score range
  const members = await redis.zrangebyscore(zsetKey, min, max);
  if (members.length === 0) {
    return [];
  }

  const payloads = await redis.hmget(hashKey, ...members);
  const hotels: HotelOffer[] = [];

  for (const payload of payloads) {
    if (!payload) {
      continue;
    }
    hotels.push(JSON.parse(payload) as HotelOffer);
  }

  hotels.sort((a, b) => a.name.localeCompare(b.name));
  return hotels;
}
