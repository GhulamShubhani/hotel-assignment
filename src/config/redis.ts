import Redis from 'ioredis';
import { env } from './env';
import { logger } from '../utils/logger';

let redisClient: Redis | null = null;

export function getRedisClient(): Redis {
  if (redisClient) {
    return redisClient;
  }

  redisClient = new Redis({
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    maxRetriesPerRequest: 3,
    lazyConnect: true,
    enableReadyCheck: true,
  });

  redisClient.on('error', (error: Error) => {
    logger.error('Redis client error', { error: error.message });
  });

  redisClient.on('connect', () => {
    logger.info('Redis connected', { host: env.REDIS_HOST, port: env.REDIS_PORT });
  });

  return redisClient;
}

export async function connectRedis(): Promise<void> {
  const client = getRedisClient();
  if (client.status === 'wait' || client.status === 'end') {
    await client.connect();
  }
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }
}

export async function pingRedis(): Promise<boolean> {
  try {
    const client = getRedisClient();
    if (client.status !== 'ready') {
      await connectRedis();
    }
    const result = await client.ping();
    return result === 'PONG';
  } catch {
    return false;
  }
}
