export interface PaymentsReportRow {
  contractId: number;
  propertyId: number;
  propertyAddress: string;
  tenantId: number;
  tenantName: string;
  paymentMonth: string;
  paidAmount: number;
  lateFeeAmount: number;
  currency: string;
}

export interface MonthlyIncomeReportRow {
  month: string;
  totalIncome: number;
  totalLateFees: number;
  currency: string;
}

export interface ReportFilters {
  startDate?: string;
  endDate?: string;
  ownerId?: number;
  propertyId?: number;
  tenantId?: number;
  month?: string;
}
