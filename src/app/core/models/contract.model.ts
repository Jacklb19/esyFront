export type ContractStatus = 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'CANCELLED';

export interface Contract {
  id: number;
  propertyId: number;
  tenantId: number;
  tenantName: string;
  startDate: string;
  endDate: string;
  durationMonths: number;
  monthlyRentAmount: number;
  monthlyRentCurrency: string;
  cutoffDay: number;
  depositAmount: number;
  depositCurrency: string;
  status: ContractStatus;
  cancellationReason?: string;
  cancellationDate?: string;
  propertyAddress?: string;
}

export interface ContractCreateRequest {
  propertyId: number;
  tenantId: number;
  startDate: string;
  durationMonths: number;
  monthlyRentAmount: number;
  monthlyRentCurrency: string;
  cutoffDay: number;
  depositAmount: number;
  depositCurrency: string;
}

export interface ContractCancelRequest {
  reason: string;
  date: string;
}
