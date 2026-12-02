import {
  Client,
  Connection,
  WorkflowExecutionAlreadyStartedError,
  WorkflowHandle,
} from '@temporalio/client';
import { temporalConfig } from '../config/temporal';
import { HotelOffer } from '../types/hotel.types';
import { logger } from '../utils/logger';
import { hotelAggregationWorkflow } from './workflows/hotel.workflow';

let temporalClient: Client | null = null;
let temporalConnection: Connection | null = null;

export async function getTemporalClient(): Promise<Client> {
  if (temporalClient) {
    return temporalClient;
  }

  temporalConnection = await Connection.connect({
    address: temporalConfig.address,
  });

  temporalClient = new Client({
    connection: temporalConnection,
    namespace: temporalConfig.namespace,
  });

  logger.info('Temporal client connected', {
    address: temporalConfig.address,
    namespace: temporalConfig.namespace,
  });

  return temporalClient;
}

export async function closeTemporalClient(): Promise<void> {
  if (temporalConnection) {
    await temporalConnection.close();
    temporalConnection = null;
    temporalClient = null;
  }
}

export async function pingTemporal(): Promise<boolean> {
  try {
    const client = await getTemporalClient();
    await client.workflowService.getSystemInfo({});
    return true;
  } catch {
    return false;
  }
}

function buildWorkflowId(city: string): string {
  return `hotel-aggregation-${city.trim().toLowerCase()}`;
}

export async function runHotelAggregationWorkflow(city: string): Promise<HotelOffer[]> {
  const client = await getTemporalClient();
  const workflowId = buildWorkflowId(city);

  let handle: WorkflowHandle<typeof hotelAggregationWorkflow>;

  try {
    handle = await client.workflow.start(hotelAggregationWorkflow, {
      taskQueue: temporalConfig.taskQueue,
      workflowId,
      args: [city],
      workflowIdReusePolicy: 'ALLOW_DUPLICATE',
      workflowExecutionTimeout: '1 minute',
    });
    logger.info('Started hotel aggregation workflow', { workflowId, city });
  } catch (error) {
    if (error instanceof WorkflowExecutionAlreadyStartedError) {
      logger.info('Reusing active hotel aggregation workflow', { workflowId, city });
      handle = client.workflow.getHandle(workflowId);
    } else {
      logger.error('Failed to start hotel aggregation workflow', {
        workflowId,
        city,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  return handle.result();
}
