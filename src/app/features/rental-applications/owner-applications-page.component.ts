import { Component, OnInit, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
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
  imports: [DecimalPipe, FormsModule, RouterLink, DateCoPipe],
  templateUrl: './owner-applications-page.component.html',
  styleUrl: './owner-applications-page.component.scss'
})
export class OwnerApplicationsPageComponent implements OnInit {
  private readonly applicationsApi = inject(RentalApplicationsApiService);
  private readonly propertiesApi = inject(PropertiesApiService);
  readonly authState = inject(AuthStateService);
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

  approvalStep = 1;
  tenantSignature: string | null = null;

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
    this.approvalStep = 1;
    try {
      this.tenantSignature = localStorage.getItem(`esy_signature_${app.propertyId}`);
    } catch (e) {
      this.tenantSignature = null;
    }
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

  goToStep(step: number): void {
    this.approvalStep = step;
  }

  exportContractToPDF(): void {
    if (!this.approveTarget) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Por favor permite las ventanas emergentes para descargar el contrato.');
      return;
    }

    const formatter = new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: this.monthlyRentCurrency,
      maximumFractionDigits: 0
    });
    const formattedRent = formatter.format(this.monthlyRentAmount);
    const formattedDeposit = formatter.format(this.depositAmount);

    const tenantSigHtml = this.tenantSignature 
      ? `<img src="${this.tenantSignature}" alt="Firma del Inquilino" style="max-height: 80px; display: block;" />`
      : `<p style="font-family: 'Herr Von Muellerhoff', cursive, sans-serif; font-size: 32px; margin: 0; color: #8c7853; line-height: 1;">${this.approveTarget.tenantName}</p>
         <span style="font-size: 10px; color: #8c8c8c; display: block;">(Firma digital verificada esyRent)</span>`;

    const ownerName = this.authState.getCurrentUser()?.fullName || 'Propietario esyRent';

    printWindow.document.write(`
      <html>
        <head>
          <title>CONTRATO DE ARRENDAMIENTO - esyRent</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Herr+Von+Muellerhoff&family=Inter:wght@400;600;700&family=Playfair+Display:ital,wght@0,600;1,400&display=swap');
            body {
              font-family: 'Inter', sans-serif;
              color: #2b2b2b;
              margin: 40px;
              line-height: 1.6;
              font-size: 13px;
              background-color: #fff;
            }
            .contract-title {
              text-align: center;
              font-family: 'Playfair Display', serif;
              font-size: 20px;
              font-weight: bold;
              margin-bottom: 25px;
              text-transform: uppercase;
              color: #2b2b2b;
              border-bottom: 2px solid #8c7853;
              padding-bottom: 10px;
            }
            .section-title {
              font-family: 'Playfair Display', serif;
              font-size: 13px;
              font-weight: bold;
              margin-top: 20px;
              margin-bottom: 10px;
              text-transform: uppercase;
              border-bottom: 1px solid #e8e5e0;
              padding-bottom: 4px;
              color: #8c7853;
            }
            .clause {
              margin-bottom: 12px;
              text-align: justify;
            }
            .clause-title {
              font-weight: bold;
              color: #2b2b2b;
            }
            .signature-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 40px;
              margin-top: 45px;
              page-break-inside: avoid;
            }
            .signature-box {
              border-top: 1px solid #8c7853;
              padding-top: 10px;
            }
            .signature-title {
              font-size: 11px;
              font-weight: bold;
              text-transform: uppercase;
              margin-bottom: 12px;
              color: #666;
            }
            .meta-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 20px;
            }
            .meta-table td {
              padding: 6px 10px;
              border: 1px solid #e8e5e0;
            }
            .meta-table td.label {
              font-weight: bold;
              background-color: #fdfaf5;
              width: 30%;
              color: #4a4a4a;
            }
            @media print {
              body { margin: 20px; }
            }
          </style>
        </head>
        <body>
          <div class="contract-title">Contrato de Arrendamiento de Vivienda Urbana</div>
          
          <p>Conste por el presente documento el Contrato de Arrendamiento de Vivienda Urbana que se celebra de común acuerdo entre las partes abajo firmantes, bajo las siguientes condiciones:</p>
          
          <div class="section-title">1. Partes Contratantes</div>
          <table class="meta-table">
            <tr>
              <td class="label">Arrendador (Propietario)</td>
              <td>\${ownerName}</td>
            </tr>
            <tr>
              <td class="label">Arrendatario (Inquilino)</td>
              <td>\${this.approveTarget.tenantName}</td>
            </tr>
            <tr>
              <td class="label">Dirección del Inmueble</td>
              <td>\${this.approveTarget.propertyAddress}</td>
            </tr>
          </table>

          <div class="section-title">2. Términos y Condiciones Económicas</div>
          <table class="meta-table">
            <tr>
              <td class="label">Fecha de Inicio</td>
              <td>\${this.startDate}</td>
            </tr>
            <tr>
              <td class="label">Duración del Contrato</td>
              <td>\${this.durationMonths} meses</td>
            </tr>
            <tr>
              <td class="label">Canon de Arrendamiento</td>
              <td>\${formattedRent} \${this.monthlyRentCurrency} mensuales</td>
            </tr>
            <tr>
              <td class="label">Día de Corte de Pago</td>
              <td>Día \${this.cutoffDay} de cada mes</td>
            </tr>
            <tr>
              <td class="label">Depósito de Garantía</td>
              <td>\${formattedDeposit} \${this.depositCurrency}</td>
            </tr>
          </table>

          <div class="section-title">3. Cláusulas del Contrato</div>
          
          <div class="clause">
            <span class="clause-title">Primera. Objeto del Contrato:</span> El Arrendador entrega en arrendamiento al Arrendatario el uso y goce del inmueble ubicado en la dirección descrita en la sección 1, destinado única y exclusivamente a vivienda familiar.
          </div>
          
          <div class="clause">
            <span class="clause-title">Segunda. Pago del Canon:</span> El Arrendatario se obliga a pagar al Arrendador por concepto de canon de arrendamiento la suma establecida en la sección 2. El pago deberá realizarse de forma anticipada dentro de los primeros \${this.cutoffDay} días calendario de cada período mensual.
          </div>

          <div class="clause">
            <span class="clause-title">Tercera. Depósito de Garantía:</span> A la firma del presente contrato, el Arrendatario hace entrega de la suma indicada en la sección 2 por concepto de depósito de garantía. Dicha suma se destinará exclusivamente a garantizar la conservación del inmueble y el cumplimiento de las obligaciones contractuales, y será devuelta al finalizar el contrato tras descontar posibles deudas o reparaciones imputables al Arrendatario.
          </div>

          <div class="clause">
            <span class="clause-title">Cuarta. Vigencia y Prórroga:</span> El término de duración del arrendamiento será el pactado en la sección 2. Si ninguna de las partes notifica por escrito su intención de no prorrogar el contrato con al menos tres (3) meses de antelación a su fecha de terminación, este se prorrogará automáticamente por períodos iguales.
          </div>

          <div class="clause">
            <span class="clause-title">Quinta. Conservación del Inmueble:</span> El Arrendatario declara recibir el inmueble en buen estado de conservación y funcionamiento de sus servicios, y se obliga a mantenerlo en el mismo estado, salvo el desgaste natural derivado de un uso legítimo y adecuado.
          </div>

          <p style="margin-top: 25px;">Para constancia de lo anterior, las partes firman el presente acuerdo en las fechas registradas electrónicamente en el sistema esyRent.</p>

          <div class="signature-grid">
            <div class="signature-box">
              <div class="signature-title">Por el Arrendador (Propietario)</div>
              <p style="font-family: 'Herr Von Muellerhoff', cursive, sans-serif; font-size: 32px; margin: 0; color: #8c7853; line-height: 1;">
                \${ownerName}
              </p>
              <span style="font-size: 10px; color: #8c8c8c; display: block; margin-top: 5px;">Firma Digital Autorizada</span>
            </div>
            <div class="signature-box">
              <div class="signature-title">Por el Arrendatario (Inquilino)</div>
              <div style="min-height: 80px; display: flex; align-items: flex-end;">
                \${tenantSigHtml}
              </div>
            </div>
          </div>

          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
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
