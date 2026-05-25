import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  ApproveRentalApplicationRequest,
  RentalApplication
} from '../../core/models/rental-application.model';
import { RentalApplicationsApiService } from '../../core/services/rental-applications-api.service';
import { PropertiesApiService } from '../../core/services/properties-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import {
  rentalApplicationStatusClass,
  rentalApplicationStatusLabel
} from '../../shared/utils/status-labels';
import { DateCoPipe } from '../../shared/pipes/date-co.pipe';

@Component({
  selector: 'app-owner-applications-page',
  standalone: true,
  imports: [FormsModule, RouterLink, DateCoPipe],
  templateUrl: './owner-applications-page.component.html',
  styleUrl: './owner-applications-page.component.scss'
})
export class OwnerApplicationsPageComponent implements OnInit {
  private readonly applicationsApi = inject(RentalApplicationsApiService);
  private readonly propertiesApi = inject(PropertiesApiService);
  private readonly authState = inject(AuthStateService);
  private readonly router = inject(Router);

  applications: RentalApplication[] = [];
  loading = false;
  processing = false;
  errorMessage = '';
  successMessage = '';

  approveTarget: RentalApplication | null = null;
  rejectTarget: RentalApplication | null = null;
  rejectReason = '';

  startDate = '';
  durationMonths = 12;
  monthlyRentAmount = 0;
  monthlyRentCurrency = 'COP';
  cutoffDay = 5;
  depositAmount = 0;
  depositCurrency = 'COP';

  ngOnInit(): void {
    this.startDate = new Date().toISOString().slice(0, 10);
    this.load();
  }

  load(): void {
    const user = this.authState.getCurrentUser();
    if (!user) {
      this.errorMessage = 'No hay sesión activa.';
      return;
    }
    this.loading = true;
    this.applicationsApi.getByOwner(user.id).subscribe({
      next: (data) => {
        this.applications = data;
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  openApprove(app: RentalApplication): void {
    this.approveTarget = app;
    this.rejectTarget = null;
    this.errorMessage = '';
    this.propertiesApi.getProperty(app.propertyId).subscribe({
      next: (property) => {
        this.monthlyRentAmount = property.referenceRentAmount;
        this.monthlyRentCurrency = property.referenceRentCurrency;
      },
      error: () => {
        this.monthlyRentAmount = 0;
      }
    });
  }

  closeApprove(): void {
    this.approveTarget = null;
  }

  openReject(app: RentalApplication): void {
    this.rejectTarget = app;
    this.approveTarget = null;
    this.rejectReason = '';
    this.errorMessage = '';
  }

  closeReject(): void {
    this.rejectTarget = null;
  }

  confirmApprove(): void {
    if (!this.approveTarget) {
      return;
    }
    const payload: ApproveRentalApplicationRequest = {
      startDate: this.startDate,
      durationMonths: this.durationMonths,
      monthlyRentAmount: this.monthlyRentAmount,
      monthlyRentCurrency: this.monthlyRentCurrency,
      cutoffDay: this.cutoffDay,
      depositAmount: this.depositAmount,
      depositCurrency: this.depositCurrency
    };
    this.processing = true;
    this.applicationsApi.approve(this.approveTarget.id, payload).subscribe({
      next: (result) => {
        this.processing = false;
        this.approveTarget = null;
        this.successMessage = 'Solicitud aprobada y contrato creado.';
        if (result.contractId) {
          this.router.navigate(['/contracts', result.contractId]);
        } else {
          this.load();
        }
      },
      error: (error) => {
        this.processing = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  confirmReject(): void {
    if (!this.rejectTarget) {
      return;
    }
    this.processing = true;
    this.applicationsApi
      .reject(this.rejectTarget.id, { reason: this.rejectReason.trim() || undefined })
      .subscribe({
        next: () => {
          this.processing = false;
          this.rejectTarget = null;
          this.successMessage = 'Solicitud rechazada.';
          this.load();
        },
        error: (error) => {
          this.processing = false;
          this.errorMessage = mapApiError(error);
        }
      });
  }

  statusLabel(status: RentalApplication['status']): string {
    return rentalApplicationStatusLabel(status);
  }

  statusClass(status: RentalApplication['status']): string {
    return rentalApplicationStatusClass(status);
  }
}
