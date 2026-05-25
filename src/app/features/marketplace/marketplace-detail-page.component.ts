import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Property } from '../../core/models/property.model';
import { FileRecord } from '../../core/models/file.model';
import { PropertiesApiService } from '../../core/services/properties-api.service';
import { RentalApplicationsApiService } from '../../core/services/rental-applications-api.service';
import { FilesApiService } from '../../core/services/files-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { FavoritesService } from '../../core/services/favorites.service';
import { PropertyHistoryService } from '../../core/services/property-history.service';
import { canApplyToRent } from '../../shared/utils/permission.utils';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { parsePositiveInt } from '../../shared/validation/input-sanitizer';
import { propertyTypeLabel } from '../../shared/utils/status-labels';

@Component({
  selector: 'app-marketplace-detail-page',
  standalone: true,
  imports: [DecimalPipe, FormsModule, RouterLink],
  templateUrl: './marketplace-detail-page.component.html',
  styleUrl: './marketplace-detail-page.component.scss'
})
export class MarketplaceDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly propertiesApi = inject(PropertiesApiService);
  private readonly applicationsApi = inject(RentalApplicationsApiService);
  private readonly filesApi = inject(FilesApiService);
  private readonly authState = inject(AuthStateService);
  readonly favoritesService = inject(FavoritesService);
  readonly historyService = inject(PropertyHistoryService);

  property: Property | null = null;
  files: FileRecord[] = [];
  loading = false;
  filesLoading = false;
  submitting = false;
  errorMessage = '';
  successMessage = '';
  showApplyModal = false;
  applicationMessage = '';
  showContractModal = false;
  contractSigned = false;
  private isDrawing = false;
  private canvasContext: CanvasRenderingContext2D | null = null;

  // ── Calculator ──
  showCalculator = false;
  utilityEstimate = 150_000;  // slider value (COP)
  readonly depositMonths = 2;

  ngOnInit(): void {
    const id = parsePositiveInt(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.errorMessage = 'Propiedad no válida.';
      return;
    }
    this.loadProperty(id);
    this.loadFiles(id);
  }

  get canApply(): boolean {
    return (
      canApplyToRent(this.authState.getCurrentUser()?.role) &&
      this.property?.status === 'AVAILABLE'
    );
  }

  get imageFiles(): FileRecord[] {
    return this.files.filter((f) => /\.(jpe?g|png|gif|webp)/i.test(f.filename || f.url));
  }

  // ── Favorites ──
  get isFavorite(): boolean {
    this.favoritesService.favoriteIds(); // subscribe to signal
    return this.property ? this.favoritesService.isFavorite(this.property.id) : false;
  }

  toggleFavorite(): void {
    if (this.property) {
      this.favoritesService.toggle(this.property.id);
    }
  }

  // ── Calculator helpers ──
  get rentAmount(): number {
    return this.property?.referenceRentAmount ?? 0;
  }

  get currency(): string {
    return this.property?.referenceRentCurrency ?? 'COP';
  }

  get depositTotal(): number {
    return this.rentAmount * this.depositMonths;
  }

  get totalFirstMonth(): number {
    return this.rentAmount + this.depositTotal + this.utilityEstimate;
  }

  get recommendedIncome(): number {
    // 30% rule: monthly rent should be ≤ 30% of income
    return Math.ceil((this.rentAmount + this.utilityEstimate) / 0.3);
  }

  get utilityMin(): number {
    return Math.round(this.rentAmount * 0.05);
  }

  get utilityMax(): number {
    return Math.round(this.rentAmount * 0.5);
  }

  get utilityPct(): number {
    const range = this.utilityMax - this.utilityMin;
    if (!range) return 0;
    return Math.round(((this.utilityEstimate - this.utilityMin) / range) * 100);
  }

  openCalculator(): void {
    // Reset slider to 10% of rent
    this.utilityEstimate = Math.round(this.rentAmount * 0.1);
    this.showCalculator = true;
  }

  closeCalculator(): void {
    this.showCalculator = false;
  }

  exportToPDF(): void {
    if (!this.property) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Por favor permite las ventanas emergentes para descargar el reporte.');
      return;
    }

    const formatter = new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: this.currency,
      maximumFractionDigits: 0
    });
    const formattedRent = formatter.format(this.rentAmount);
    const formattedDeposit = formatter.format(this.depositTotal);
    const formattedUtilities = formatter.format(this.utilityEstimate);
    const formattedTotal = formatter.format(this.totalFirstMonth);
    const formattedIncome = formatter.format(this.recommendedIncome);

    printWindow.document.write(`
      <html>
        <head>
          <title>Reporte de Costos de Alquiler - esyRent</title>
          <style>
            body {
              font-family: 'Helvetica Neue', Arial, sans-serif;
              color: #2b2b2b;
              margin: 40px;
              line-height: 1.5;
            }
            .header {
              border-bottom: 2px solid #e0895a;
              padding-bottom: 20px;
              margin-bottom: 30px;
              display: flex;
              justify-content: space-between;
              align-items: flex-end;
            }
            .logo {
              font-size: 28px;
              font-weight: 800;
              color: #e0895a;
              letter-spacing: -0.02em;
            }
            .title {
              font-size: 18px;
              font-weight: 600;
              color: #4a4a4a;
            }
            .meta {
              font-size: 14px;
              color: #333;
              margin-bottom: 30px;
              background-color: #fcfbf9;
              padding: 15px;
              border: 1px solid #e8e5e0;
              border-radius: 6px;
            }
            .table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 30px;
            }
            .table th, .table td {
              padding: 12px 16px;
              text-align: left;
              border-bottom: 1px solid #e8e5e0;
            }
            .table th {
              background-color: #f5f2eb;
              font-weight: 700;
              text-transform: uppercase;
              font-size: 11px;
              letter-spacing: 0.05em;
              color: #666;
            }
            .total-row {
              font-size: 16px;
              font-weight: bold;
              background-color: #fdfaf5;
              border-top: 2px solid #e0895a;
            }
            .total-row td {
              color: #e0895a;
            }
            .card {
              background-color: #fdfaf5;
              border-left: 4px solid #e0895a;
              padding: 20px;
              margin-bottom: 30px;
              border-radius: 0 6px 6px 0;
              border-top: 1px solid #e8e5e0;
              border-right: 1px solid #e8e5e0;
              border-bottom: 1px solid #e8e5e0;
            }
            .card-title {
              font-weight: 700;
              margin-bottom: 8px;
              font-size: 16px;
              color: #e0895a;
            }
            .disclaimer {
              font-size: 11px;
              color: #8c8c8c;
              margin-top: 60px;
              text-align: center;
              border-top: 1px solid #e8e5e0;
              padding-top: 20px;
            }
            @media print {
              body { margin: 20px; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="logo">esyRent</div>
            <div class="title">Presupuesto Estimado de Arriendo</div>
          </div>
          
          <div class="meta">
            <strong>Inmueble:</strong> ${this.property.address}<br>
            <strong>Área:</strong> ${this.property.areaM2} m²<br>
            <strong>Propietario:</strong> ${this.property.ownerName}<br>
            <strong>Fecha de generación:</strong> ${new Date().toLocaleDateString('es-CO')}
          </div>

          <table class="table">
            <thead>
              <tr>
                <th>Concepto</th>
                <th style="text-align: right;">Monto</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Primer mes de arriendo</td>
                <td style="text-align: right;">${formattedRent}</td>
              </tr>
              <tr>
                <td>Depósito de garantía (${this.depositMonths} meses)</td>
                <td style="text-align: right;">${formattedDeposit}</td>
              </tr>
              <tr>
                <td>Servicios públicos (estimado)</td>
                <td style="text-align: right;">${formattedUtilities}</td>
              </tr>
              <tr class="total-row">
                <td><strong>Total estimado primer mes</strong></td>
                <td style="text-align: right;"><strong>${formattedTotal}</strong></td>
              </tr>
            </tbody>
          </table>

          <div class="card">
            <div class="card-title">Ingreso Mensual Recomendado: ${formattedIncome}</div>
            <div>Basado en la regla financiera del 30%: los gastos de vivienda no deberían superar el 30% de los ingresos mensuales totales del hogar para asegurar estabilidad y sostenibilidad financiera.</div>
          </div>

          <div class="disclaimer">
            Este reporte es una simulación informativa con fines de planificación presupuestaria. Los costos reales del arriendo y consumos de servicios públicos pueden variar según las condiciones contractuales finales y el consumo individual.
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

  // ── Load ──
  loadProperty(id: number): void {
    this.loading = true;
    this.propertiesApi.getProperty(id).subscribe({
      next: (property) => {
        this.property = property;
        this.loading = false;
        this.historyService.trackView(property.id);
        if (property.status !== 'AVAILABLE') {
          this.errorMessage = 'Esta propiedad ya no está disponible.';
        }
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }

  loadFiles(id: number): void {
    this.filesLoading = true;
    this.filesApi.getByProperty(id).subscribe({
      next: (files) => {
        this.files = files;
        this.filesLoading = false;
      },
      error: () => {
        this.files = [];
        this.filesLoading = false;
      }
    });
  }

  openApplyModal(): void {
    this.showApplyModal = true;
    this.applicationMessage = '';
    this.errorMessage = '';
  }

  closeApplyModal(): void {
    this.showApplyModal = false;
  }

  submitApplication(): void {
    if (!this.property) return;
    this.submitting = true;
    this.errorMessage = '';
    this.applicationsApi
      .create({
        propertyId: this.property.id,
        message: this.applicationMessage.trim() || undefined
      })
      .subscribe({
        next: () => {
          this.submitting = false;
          this.showApplyModal = false;
          this.successMessage = 'Solicitud enviada. El propietario la revisará pronto.';
          this.router.navigate(['/my-applications']);
        },
        error: (error) => {
          this.submitting = false;
          this.errorMessage = mapApiError(error);
        }
      });
  }

  typeLabel(type: Property['type'] | undefined): string {
    return type ? propertyTypeLabel(type) : '';
  }

  openContractModal(): void {
    this.showContractModal = true;
    setTimeout(() => {
      this.initCanvas();
    }, 50);
  }

  closeContractModal(): void {
    this.showContractModal = false;
  }

  private initCanvas(): void {
    const canvas = document.getElementById('signature-canvas') as HTMLCanvasElement;
    if (!canvas) return;
    this.canvasContext = canvas.getContext('2d');
    if (!this.canvasContext) return;

    this.canvasContext.strokeStyle = '#1f2937';
    this.canvasContext.lineWidth = 2.5;
    this.canvasContext.lineCap = 'round';
    this.canvasContext.lineJoin = 'round';

    this.canvasContext.clearRect(0, 0, canvas.width, canvas.height);
  }

  startDrawing(event: MouseEvent | TouchEvent): void {
    event.preventDefault();
    this.isDrawing = true;
    const pos = this.getEventPos(event);
    this.canvasContext?.beginPath();
    this.canvasContext?.moveTo(pos.x, pos.y);
  }

  draw(event: MouseEvent | TouchEvent): void {
    if (!this.isDrawing) return;
    event.preventDefault();
    const pos = this.getEventPos(event);
    this.canvasContext?.lineTo(pos.x, pos.y);
    this.canvasContext?.stroke();
  }

  stopDrawing(): void {
    this.isDrawing = false;
  }

  clearSignature(): void {
    const canvas = document.getElementById('signature-canvas') as HTMLCanvasElement;
    if (canvas && this.canvasContext) {
      this.canvasContext.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  signContract(): void {
    const canvas = document.getElementById('signature-canvas') as HTMLCanvasElement;
    if (canvas && this.property) {
      try {
        const dataUrl = canvas.toDataURL();
        localStorage.setItem(`esy_signature_${this.property.id}`, dataUrl);
      } catch (e) {
        console.error('Error saving signature to localStorage', e);
      }
    }
    this.contractSigned = true;
    this.showContractModal = false;
    this.successMessage = 'El borrador del contrato ha sido pre-firmado digitalmente con éxito.';
    setTimeout(() => this.successMessage = '', 5000);
  }

  private getEventPos(event: MouseEvent | TouchEvent): { x: number; y: number } {
    const canvas = document.getElementById('signature-canvas') as HTMLCanvasElement;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    
    if (window.TouchEvent && event instanceof TouchEvent) {
      const touch = event.touches[0];
      return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top
      };
    } else {
      const mouseEvent = event as MouseEvent;
      return {
        x: mouseEvent.clientX - rect.left,
        y: mouseEvent.clientY - rect.top
      };
    }
  }
}
