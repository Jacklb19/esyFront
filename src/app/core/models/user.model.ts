import { UserRole } from './user-role.model';

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
}
