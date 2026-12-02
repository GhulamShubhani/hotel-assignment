import { supplierAHotels } from '../suppliers/supplier-a.data';
import { supplierBHotels } from '../suppliers/supplier-b.data';
import { SupplierHotel } from '../types/hotel.types';

function filterByCity(hotels: SupplierHotel[], city: string): SupplierHotel[] {
  const normalizedCity = city.trim().toLowerCase();
  return hotels.filter((hotel) => hotel.city.toLowerCase() === normalizedCity);
}

export function getSupplierAHotels(city: string): SupplierHotel[] {
  return filterByCity(supplierAHotels, city);
}

export function getSupplierBHotels(city: string): SupplierHotel[] {
  return filterByCity(supplierBHotels, city);
}
