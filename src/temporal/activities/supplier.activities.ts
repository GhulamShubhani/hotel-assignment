import axios, { AxiosError } from 'axios';
import { env } from '../../config/env';
import { SupplierHotel } from '../../types/hotel.types';
import { logger } from '../../utils/logger';

async function fetchSupplierHotels(
  supplierPath: 'supplierA' | 'supplierB',
  city: string,
): Promise<SupplierHotel[]> {
  const url = `${env.SUPPLIER_BASE_URL}/${supplierPath}/hotels`;

  try {
    logger.info('Fetching supplier hotels', { supplierPath, city, url });

    const response = await axios.get<SupplierHotel[]>(url, {
      params: { city },
      timeout: env.SUPPLIER_TIMEOUT_MS,
      validateStatus: (status) => status >= 200 && status < 300,
    });

    if (!Array.isArray(response.data)) {
      throw new Error(`Invalid response format from ${supplierPath}`);
    }

    logger.info('Supplier hotels fetched', {
      supplierPath,
      city,
      count: response.data.length,
    });

    return response.data;
  } catch (error) {
    const axiosError = error as AxiosError;
    const details =
      axiosError.code === 'ECONNABORTED'
        ? `Request to ${supplierPath} timed out after ${env.SUPPLIER_TIMEOUT_MS}ms`
        : axiosError.message;

    logger.error('Supplier fetch failed', {
      supplierPath,
      city,
      error: details,
    });

    throw new Error(`Failed to fetch hotels from ${supplierPath}: ${details}`);
  }
}

export async function fetchSupplierAHotels(city: string): Promise<SupplierHotel[]> {
  return fetchSupplierHotels('supplierA', city);
}

export async function fetchSupplierBHotels(city: string): Promise<SupplierHotel[]> {
  return fetchSupplierHotels('supplierB', city);
}
