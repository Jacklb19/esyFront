export type PaymentStatus = 'ON_TIME' | 'LATE';

export interface Payment {
  id: number;
  contractId: number;
  paymentMonth: string;
  amount: number;
  currency: string;
  paymentDate: string;
  status: PaymentStatus;
  lateFeeAmount: number;
  lateFeeCurrency: string;
}

export interface PaymentCreateRequest {
  contractId: number;
  paymentMonth: string;
  amount: number;
  currency: string;
  paymentDate: string;
}
