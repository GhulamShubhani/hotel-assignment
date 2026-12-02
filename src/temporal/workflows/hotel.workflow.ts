import { proxyActivities } from '@temporalio/workflow';
import type * as activities from '../activities/supplier.activities';
import type { HotelOffer, SupplierHotel, SupplierName } from '../../types/hotel.types';

const { fetchSupplierAHotels, fetchSupplierBHotels } = proxyActivities<typeof activities>({
  startToCloseTimeout: '15 seconds',
  retry: {
    initialInterval: '1 second',
    backoffCoefficient: 2,
    maximumAttempts: 3,
    maximumInterval: '10 seconds',
    nonRetryableErrorTypes: [],
  },
});

function normalizeHotelName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function toOffer(hotel: SupplierHotel, supplier: SupplierName): HotelOffer {
  return {
    name: hotel.name.trim().replace(/\s+/g, ' '),
    price: hotel.price,
    supplier,
    commissionPct: hotel.commissionPct,
  };
}

function selectCheaperOffer(
  existing: HotelOffer,
  candidate: HotelOffer,
): HotelOffer {
  if (candidate.price < existing.price) {
    return candidate;
  }
  if (candidate.price > existing.price) {
    return existing;
  }
  // Equal price: Supplier A wins as tie-breaker
  if (candidate.supplier === 'Supplier A') {
    return candidate;
  }
  return existing;
}

function mergeSupplierOffers(
  supplierAHotels: SupplierHotel[],
  supplierBHotels: SupplierHotel[],
): HotelOffer[] {
  const offersByName = new Map<string, HotelOffer>();

  for (const hotel of supplierAHotels) {
    const key = normalizeHotelName(hotel.name);
    offersByName.set(key, toOffer(hotel, 'Supplier A'));
  }

  for (const hotel of supplierBHotels) {
    const key = normalizeHotelName(hotel.name);
    const candidate = toOffer(hotel, 'Supplier B');
    const existing = offersByName.get(key);

    if (!existing) {
      offersByName.set(key, candidate);
      continue;
    }

    offersByName.set(key, selectCheaperOffer(existing, candidate));
  }

  return Array.from(offersByName.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export async function hotelAggregationWorkflow(city: string): Promise<HotelOffer[]> {
  const [supplierAHotels, supplierBHotels] = await Promise.all([
    fetchSupplierAHotels(city),
    fetchSupplierBHotels(city),
  ]);

  return mergeSupplierOffers(supplierAHotels, supplierBHotels);
}
