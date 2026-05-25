import { ContractStatus } from '../../core/models/contract.model';
import { MaintenanceCategory, MaintenanceStatus, MaintenanceUrgency } from '../../core/models/maintenance.model';
import { PaymentStatus } from '../../core/models/payment.model';
import { PropertyStatus, PropertyType } from '../../core/models/property.model';
import { RentalApplicationStatus } from '../../core/models/rental-application.model';
import { UserRole } from '../../core/models/user-role.model';

const USER_ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrador',
  OWNER: 'Propietario',
  TENANT: 'Inquilino'
};


const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  HOUSE: 'Casa',
  APARTMENT: 'Apartamento',
  COMMERCIAL: 'Comercial',
  WAREHOUSE: 'Bodega'
};

const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  AVAILABLE: 'Disponible',
  RENTED: 'Arrendada'
};

const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  ACTIVE: 'Activo',
  EXPIRING_SOON: 'Por vencer',
  EXPIRED: 'Vencido',
  CANCELLED: 'Cancelado'
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  ON_TIME: 'A tiempo',
  LATE: 'Atrasado'
};

const MAINTENANCE_STATUS_LABELS: Record<MaintenanceStatus, string> = {
  OPEN: 'Abierto',
  IN_PROGRESS: 'En progreso',
  CLOSED: 'Cerrado'
};

const RENTAL_APPLICATION_STATUS_LABELS: Record<RentalApplicationStatus, string> = {
  PENDING: 'Pendiente',
  APPROVED: 'Aprobada',
  REJECTED: 'Rechazada',
  CANCELLED: 'Cancelada'
};

const URGENCY_LABELS: Record<MaintenanceUrgency, string> = {
  LOW: 'Baja',
  MEDIUM: 'Media',
  HIGH: 'Alta'
};

const MAINTENANCE_CATEGORY_LABELS: Record<MaintenanceCategory, string> = {
  ELECTRICAL: 'Electricidad',
  PLUMBING: 'Plomería',
  CLEANING: 'Limpieza',
  STRUCTURAL: 'Estructural',
  PAINTING: 'Pintura',
  OTHER: 'Otro'
};

export function propertyTypeLabel(type: PropertyType): string {
  return PROPERTY_TYPE_LABELS[type] ?? type;
}

export function propertyStatusLabel(status: PropertyStatus): string {
  return PROPERTY_STATUS_LABELS[status] ?? status;
}

export function contractStatusLabel(status: ContractStatus): string {
  return CONTRACT_STATUS_LABELS[status] ?? status;
}

export function paymentStatusLabel(status: PaymentStatus): string {
  return PAYMENT_STATUS_LABELS[status] ?? status;
}

export function maintenanceStatusLabel(status: MaintenanceStatus): string {
  return MAINTENANCE_STATUS_LABELS[status] ?? status;
}

export function urgencyLabel(urgency: MaintenanceUrgency): string {
  return URGENCY_LABELS[urgency] ?? urgency;
}

export function maintenanceCategoryLabel(category: MaintenanceCategory): string {
  return MAINTENANCE_CATEGORY_LABELS[category] ?? category;
}

export function rentalApplicationStatusLabel(status: RentalApplicationStatus): string {
  return RENTAL_APPLICATION_STATUS_LABELS[status] ?? status;
}

export function rentalApplicationStatusClass(status: RentalApplicationStatus): string {
  switch (status) {
    case 'PENDING':
      return 'status-pending';
    case 'APPROVED':
      return 'status-active';
    case 'REJECTED':
      return 'status-late';
    case 'CANCELLED':
      return 'status-cancelled';
    default:
      return '';
  }
}

export function contractStatusClass(status: ContractStatus): string {
  switch (status) {
    case 'ACTIVE':
      return 'status-active';
    case 'EXPIRING_SOON':
      return 'status-pending';
    case 'EXPIRED':
      return 'status-expired';
    case 'CANCELLED':
      return 'status-cancelled';
    default:
      return '';
  }
}

export function paymentStatusClass(status: PaymentStatus): string {
  switch (status) {
    case 'ON_TIME':
      return 'status-paid';
    case 'LATE':
      return 'status-late';
    default:
      return '';
  }
}

export function propertyStatusClass(status: PropertyStatus): string {
  switch (status) {
    case 'AVAILABLE':
      return 'status-available';
    case 'RENTED':
      return 'status-occupied';
    default:
      return '';
  }
}

export function maintenanceStatusClass(status: MaintenanceStatus): string {
  switch (status) {
    case 'OPEN':
      return 'status-open';
    case 'IN_PROGRESS':
      return 'status-in-progress';
    case 'CLOSED':
      return 'status-resolved';
    default:
      return '';
  }
}

export function userRoleLabel(role: UserRole): string {
  return USER_ROLE_LABELS[role] ?? role;
}

