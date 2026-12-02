import { createTemporalWorker } from '../temporal/worker';
import { logger } from '../utils/logger';
import { retry } from '../utils/retry';

async function main(): Promise<void> {
  const worker = await retry('Temporal worker', createTemporalWorker);

  logger.info('Starting Temporal worker');
  await worker.run();
}

main().catch((error: unknown) => {
  logger.error('Temporal worker failed', {
    error: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});
