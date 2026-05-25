import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { User } from '../../core/models/user.model';
import { UserRole } from '../../core/models/user-role.model';
import { UsersApiService } from '../../core/services/users-api.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { userRoleLabel } from '../../shared/utils/status-labels';

@Component({
  selector: 'app-users-list-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './users-list-page.component.html',
  styleUrl: './users-list-page.component.scss'
})
export class UsersListPageComponent implements OnInit {
  private readonly usersApi = inject(UsersApiService);

  roleLabel(role: UserRole): string {
    return userRoleLabel(role);
  }


  users: User[] = [];
  filtered: User[] = [];
  loading = false;
  errorMessage = '';

  searchTerm = '';
  selectedRole: UserRole | '' = '';

  readonly roles: UserRole[] = ['ADMIN', 'OWNER', 'TENANT'];

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.errorMessage = '';
    this.usersApi.getUsers().subscribe({
      next: (users) => {
        this.users = users;
        this.applyFilters();
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  applyFilters(): void {
    const term = this.searchTerm.trim().toLowerCase();
    this.filtered = this.users.filter((user) => {
      const matchesSearch =
        !term ||
        user.fullName.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        user.phone.toLowerCase().includes(term) ||
        user.id.toString().includes(term);
      const matchesRole = !this.selectedRole || user.role === this.selectedRole;
      return matchesSearch && matchesRole;
    });
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedRole = '';
    this.applyFilters();
  }

  roleClass(role: UserRole): string {
    switch (role) {
      case 'ADMIN':
        return 'status-urgent';
      case 'OWNER':
        return 'status-in-progress';
      case 'TENANT':
        return 'status-available';
      default:
        return '';
    }
  }
}
