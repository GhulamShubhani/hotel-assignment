import { NativeConnection, Worker } from '@temporalio/worker';
import { temporalConfig } from '../config/temporal';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import * as activities from './activities/supplier.activities';

export async function createTemporalWorker(): Promise<Worker> {
  const connection = await NativeConnection.connect({
    address: temporalConfig.address,
  });

  const worker = await Worker.create({
    connection,
    namespace: temporalConfig.namespace,
    taskQueue: temporalConfig.taskQueue,
    workflowsPath: require.resolve('./workflows'),
    activities,
  });

  logger.info('Temporal worker created', {
    address: temporalConfig.address,
    taskQueue: temporalConfig.taskQueue,
    supplierBaseUrl: env.SUPPLIER_BASE_URL,
  });

  return worker;
}
