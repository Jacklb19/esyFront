import { Contract } from '../../core/models/contract.model';
import { FileRecord } from '../../core/models/file.model';
import { Maintenance } from '../../core/models/maintenance.model';
import { Payment } from '../../core/models/payment.model';
import { Property } from '../../core/models/property.model';
import { RentalApplication } from '../../core/models/rental-application.model';
import {
  MonthlyIncomeReportRow,
  PaymentsReportRow
} from '../../core/models/report.model';
import { User } from '../../core/models/user.model';
import { environment } from '../../../environments/environment';

function asNumber(value: unknown): number {
  if (value == null || value === '') {
    return 0;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function asString(value: unknown): string {
  return value == null ? '' : String(value);
}

function asOptionalString(value: unknown): string | undefined {
  const s = asString(value);
  return s || undefined;
}

function paymentMonthToString(value: unknown): string {
  if (Array.isArray(value) && value.length >= 2) {
    const year = value[0];
    const month = String(value[1]).padStart(2, '0');
    return `${year}-${month}`;
  }
  return asString(value);
}

export function mapUser(raw: Record<string, unknown>): User {
  return {
    id: asNumber(raw['id']),
    fullName: asString(raw['fullName']),
    email: asString(raw['email']),
    phone: asString(raw['phone'] ?? ''),
    role: raw['role'] as User['role']
  };
}

export function mapProperty(raw: Record<string, unknown>): Property {
  return {
    id: asNumber(raw['id']),
    ownerId: asNumber(raw['ownerId']),
    ownerName: asString(raw['ownerName']),
    address: asString(raw['address']),
    type: raw['type'] as Property['type'],
    areaM2: asNumber(raw['areaM2']),
    referenceRentAmount: asNumber(raw['referenceRentAmount']),
    referenceRentCurrency: asString(raw['referenceRentCurrency']),
    description: asString(raw['description'] ?? ''),
    status: raw['status'] as Property['status'],
    attachments: raw['attachments']
      ? mapList(raw['attachments'] as unknown[], mapFileRecord)
      : []
  };
}

export function mapContract(
  raw: Record<string, unknown>,
  propertyAddress?: string
): Contract {
  return {
    id: asNumber(raw['id']),
    propertyId: asNumber(raw['propertyId']),
    tenantId: asNumber(raw['tenantId']),
    tenantName: asString(raw['tenantName']),
    startDate: asString(raw['startDate']),
    endDate: asString(raw['endDate'] ?? ''),
    durationMonths: asNumber(raw['durationMonths']),
    monthlyRentAmount: asNumber(raw['monthlyRentAmount']),
    monthlyRentCurrency: asString(raw['monthlyRentCurrency']),
    cutoffDay: asNumber(raw['cutoffDay']),
    depositAmount: asNumber(raw['depositAmount']),
    depositCurrency: asString(raw['depositCurrency']),
    status: raw['status'] as Contract['status'],
    cancellationReason: asOptionalString(raw['cancellationReason']),
    cancellationDate: asOptionalString(raw['cancellationDate']),
    propertyAddress
  };
}

export function mapPayment(raw: Record<string, unknown>): Payment {
  return {
    id: asNumber(raw['id']),
    contractId: asNumber(raw['contractId']),
    paymentMonth: paymentMonthToString(raw['paymentMonth']),
    amount: asNumber(raw['amount']),
    currency: asString(raw['currency']),
    paymentDate: asString(raw['paymentDate']),
    status: raw['status'] as Payment['status'],
    lateFeeAmount: asNumber(raw['lateFeeAmount'] ?? 0),
    lateFeeCurrency: asString(raw['lateFeeCurrency'] ?? raw['currency'] ?? 'COP')
  };
}

export function mapMaintenance(raw: Record<string, unknown>): Maintenance {
  return {
    id: asNumber(raw['id']),
    contractId: asNumber(raw['contractId']),
    description: asString(raw['description']),
    category: raw['category'] as Maintenance['category'],
    urgency: raw['urgency'] as Maintenance['urgency'],
    status: raw['status'] as Maintenance['status'],
    openedAt: asString(raw['openedAt']),
    closedAt: asOptionalString(raw['closedAt'])
  };
}

export function mapFileRecord(raw: Record<string, unknown>): FileRecord {
  const storagePath = asString(raw['storagePath']);
  const fileName = asString(raw['fileName'] ?? raw['filename']);
  const fileId = asNumber(raw['id']);
  return {
    id: fileId,
    filename: fileName,
    url: toFileUrl(fileId, storagePath),
    type: raw['type'] as FileRecord['type'],
    contentType: asOptionalString(raw['contentType']),
    sizeBytes: asNumber(raw['sizeBytes'] ?? 0),
    uploadedAt: asString(raw['uploadedAt'])
  };
}

function toFileUrl(fileId: number, storagePath: string): string {
  if (!fileId && !storagePath) {
    return '';
  }
  if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) {
    return storagePath;
  }
  if (!fileId) {
    return '';
  }
  let url = `${environment.apiUrl}/files/${fileId}/content`;
  const token =
    typeof localStorage !== 'undefined' ? localStorage.getItem('access_token') : null;
  if (token) {
    url += `?token=${encodeURIComponent(token)}`;
  }
  return url;
}

export function mapPaymentsReportRow(raw: Record<string, unknown>): PaymentsReportRow {
  return {
    contractId: asNumber(raw['contractId']),
    propertyId: asNumber(raw['propertyId']),
    propertyAddress: asString(raw['propertyAddress']),
    tenantId: asNumber(raw['tenantId']),
    tenantName: asString(raw['tenantName']),
    paymentMonth: paymentMonthToString(raw['paymentMonth']),
    paidAmount: asNumber(raw['paidAmount']),
    lateFeeAmount: asNumber(raw['lateFeeAmount'] ?? 0),
    currency: asString(raw['currency'])
  };
}

export function mapRentalApplication(raw: Record<string, unknown>): RentalApplication {
  return {
    id: asNumber(raw['id']),
    propertyId: asNumber(raw['propertyId']),
    propertyAddress: asString(raw['propertyAddress']),
    ownerId: asNumber(raw['ownerId']),
    ownerName: asString(raw['ownerName']),
    tenantId: asNumber(raw['tenantId']),
    tenantName: asString(raw['tenantName']),
    status: raw['status'] as RentalApplication['status'],
    message: asOptionalString(raw['message']),
    submittedAt: asString(raw['submittedAt']),
    resolvedAt: asOptionalString(raw['resolvedAt']),
    rejectionReason: asOptionalString(raw['rejectionReason']),
    contractId: raw['contractId'] == null ? undefined : asNumber(raw['contractId'])
  };
}

export function mapMonthlyIncomeRow(raw: Record<string, unknown>): MonthlyIncomeReportRow {
  return {
    month: paymentMonthToString(raw['month']),
    totalIncome: asNumber(raw['totalIncome']),
    totalLateFees: asNumber(raw['totalLateFees'] ?? 0),
    currency: asString(raw['currency'])
  };
}

export function mapList<T>(
  items: unknown[],
  mapper: (raw: Record<string, unknown>) => T
): T[] {
  if (!Array.isArray(items)) {
    return [];
  }
  return items.map((item) => mapper((item ?? {}) as Record<string, unknown>));
}
