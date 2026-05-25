export type MaintenanceCategory =
  | 'ELECTRICAL'
  | 'PLUMBING'
  | 'CLEANING'
  | 'STRUCTURAL'
  | 'PAINTING'
  | 'OTHER';
export type MaintenanceUrgency = 'LOW' | 'MEDIUM' | 'HIGH';
export type MaintenanceStatus = 'OPEN' | 'IN_PROGRESS' | 'CLOSED';

export interface Maintenance {
  id: number;
  contractId: number;
  description: string;
  category: MaintenanceCategory;
  urgency: MaintenanceUrgency;
  status: MaintenanceStatus;
  openedAt: string;
  closedAt?: string;
}

export interface MaintenanceCreateRequest {
  contractId: number;
  description: string;
  category: MaintenanceCategory;
  urgency: MaintenanceUrgency;
}
