import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { User } from '../../core/models/user.model';
import { UsersApiService } from '../../core/services/users-api.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';

@Component({
  selector: 'app-tenant-list-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './tenant-list-page.component.html',
  styleUrl: './tenant-list-page.component.scss'
})
export class TenantListPageComponent implements OnInit {
  private readonly usersApi = inject(UsersApiService);

  tenants: User[] = [];
  filtered: User[] = [];
  loading = false;
  errorMessage = '';

  searchTerm = '';

  ngOnInit(): void {
    this.loadTenants();
  }

  loadTenants(): void {
    this.loading = true;
    this.errorMessage = '';
    this.usersApi.getTenants().subscribe({
      next: (tenants) => {
        this.tenants = tenants;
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
    this.filtered = this.tenants.filter((tenant) => {
      if (!term) {
        return true;
      }
      return (
        tenant.fullName.toLowerCase().includes(term) ||
        tenant.email.toLowerCase().includes(term) ||
        tenant.phone.toLowerCase().includes(term) ||
        tenant.id.toString().includes(term)
      );
    });
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.applyFilters();
  }
}
