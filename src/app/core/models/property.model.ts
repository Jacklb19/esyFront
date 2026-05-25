export type PropertyType = 'HOUSE' | 'APARTMENT' | 'COMMERCIAL' | 'WAREHOUSE';
export type PropertyStatus = 'AVAILABLE' | 'RENTED';

export interface Property {
  id: number;
  ownerId: number;
  ownerName: string;
  address: string;
  type: PropertyType;
  areaM2: number;
  referenceRentAmount: number;
  referenceRentCurrency: string;
  description: string;
  status: PropertyStatus;
  attachments?: import('./file.model').FileRecord[];
}

export interface PropertyFilters {
  type?: PropertyType;
  status?: PropertyStatus;
  search?: string;
}

export interface PropertyCreateRequest {
  ownerId: number;
  address: string;
  type: PropertyType;
  areaM2: number;
  referenceRentAmount: number;
  referenceRentCurrency: string;
  description: string;
}

export interface PropertyUpdateRequest {
  address: string;
  areaM2: number;
  referenceRentAmount: number;
  referenceRentCurrency: string;
  description: string;
}
