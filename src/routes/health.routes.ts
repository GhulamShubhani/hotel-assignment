import { Router, Request, Response } from 'express';
import axios from 'axios';
import { env } from '../config/env';
import { pingRedis } from '../config/redis';
import { pingTemporal } from '../temporal/client';
import { ComponentHealth, HealthStatus } from '../types/hotel.types';
import { logger } from '../utils/logger';

const healthRoutes = Router();

async function checkComponent(
  name: string,
  check: () => Promise<boolean>,
): Promise<ComponentHealth> {
  const started = Date.now();
  try {
    const ok = await check();
    return {
      status: ok ? 'up' : 'down',
      latencyMs: Date.now() - started,
      message: ok ? undefined : `${name} check failed`,
    };
  } catch (error) {
    logger.warn('Health check failed', {
      component: name,
      error: error instanceof Error ? error.message : String(error),
    });
    return {
      status: 'down',
      latencyMs: Date.now() - started,
      message: error instanceof Error ? error.message : `${name} check failed`,
    };
  }
}

async function checkSupplier(path: 'supplierA' | 'supplierB'): Promise<boolean> {
  const response = await axios.get(`${env.SUPPLIER_BASE_URL}/${path}/hotels`, {
    params: { city: 'delhi' },
    timeout: env.SUPPLIER_TIMEOUT_MS,
    validateStatus: (status) => status >= 200 && status < 300,
  });
  return Array.isArray(response.data);
}

healthRoutes.get('/', async (_req: Request, res: Response) => {
  const [redis, temporal, supplierA, supplierB] = await Promise.all([
    checkComponent('redis', pingRedis),
    checkComponent('temporal', pingTemporal),
    checkComponent('supplierA', () => checkSupplier('supplierA')),
    checkComponent('supplierB', () => checkSupplier('supplierB')),
  ]);

  const api: ComponentHealth = {
    status: 'up',
    latencyMs: 0,
  };

  const checks = { api, redis, temporal, supplierA, supplierB };
  const downCount = Object.values(checks).filter((item) => item.status === 'down').length;

  let status: HealthStatus['status'] = 'healthy';
  let httpStatus = 200;

  if (downCount > 0 && downCount < Object.keys(checks).length - 1) {
    status = 'degraded';
    httpStatus = 200;
  }

  if (redis.status === 'down' || temporal.status === 'down') {
    status = 'unhealthy';
    httpStatus = 503;
  }

  if (downCount === Object.keys(checks).length) {
    status = 'unhealthy';
    httpStatus = 503;
  }

  const body: HealthStatus = { status, checks };
  res.status(httpStatus).json(body);
});

export { healthRoutes };
