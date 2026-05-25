export type RentalApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface RentalApplication {
  id: number;
  propertyId: number;
  propertyAddress: string;
  ownerId: number;
  ownerName: string;
  tenantId: number;
  tenantName: string;
  status: RentalApplicationStatus;
  message?: string;
  submittedAt: string;
  resolvedAt?: string;
  rejectionReason?: string;
  contractId?: number;
}

export interface CreateRentalApplicationRequest {
  propertyId: number;
  message?: string;
}

export interface ApproveRentalApplicationRequest {
  startDate: string;
  durationMonths: number;
  monthlyRentAmount: number;
  monthlyRentCurrency: string;
  cutoffDay: number;
  depositAmount: number;
  depositCurrency: string;
}

export interface RejectRentalApplicationRequest {
  reason?: string;
}
