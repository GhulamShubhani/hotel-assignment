export interface SupplierHotel {
  hotelId: string;
  name: string;
  price: number;
  city: string;
  commissionPct: number;
}

export interface HotelOffer {
  name: string;
  price: number;
  supplier: string;
  commissionPct: number;
}

export interface PriceFilter {
  minPrice?: number;
  maxPrice?: number;
}

export interface ApiSuccessResponse<T> {
  message: string;
  data: T;
}

export interface ApiErrorResponse {
  message: string;
  errors?: string[];
}

export type SupplierName = 'Supplier A' | 'Supplier B';

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  checks: {
    api: ComponentHealth;
    redis: ComponentHealth;
    temporal: ComponentHealth;
    supplierA: ComponentHealth;
    supplierB: ComponentHealth;
  };
}

export interface ComponentHealth {
  status: 'up' | 'down';
  latencyMs?: number;
  message?: string;
}
