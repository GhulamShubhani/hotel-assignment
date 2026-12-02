import { createApp } from './app';
import { env } from './config/env';
import { connectRedis, disconnectRedis } from './config/redis';
import { closeTemporalClient, getTemporalClient } from './temporal/client';
import { logger } from './utils/logger';
import { retry } from './utils/retry';

async function bootstrap(): Promise<void> {
  await retry('Redis', connectRedis);
  await retry('Temporal', getTemporalClient);

  const app = createApp();
  const server = app.listen(env.PORT, env.HOST, () => {
    logger.info('API server started', {
      host: env.HOST,
      port: env.PORT,
      env: env.NODE_ENV,
    });
  });

  const shutdown = async (signal: string) => {
    logger.info('Shutting down API server', { signal });
    server.close(async () => {
      await Promise.allSettled([disconnectRedis(), closeTemporalClient()]);
      process.exit(0);
    });
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

bootstrap().catch((error: unknown) => {
  logger.error('Failed to start API server', {
    error: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});
