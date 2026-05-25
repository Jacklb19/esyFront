import { Component, EventEmitter, Input, Output } from '@angular/core';
import {
  Maintenance,
  MaintenanceStatus
} from '../../core/models/maintenance.model';

@Component({
  selector: 'app-maintenance-advance-dialog',
  standalone: true,
  templateUrl: './maintenance-advance-dialog.component.html',
  styleUrl: './maintenance-advance-dialog.component.scss'
})
export class MaintenanceAdvanceDialogComponent {
  @Input({ required: true }) maintenance!: Maintenance;
  @Input() loading = false;
  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  nextStatusLabel(current: MaintenanceStatus): string {
    switch (current) {
      case 'OPEN':
        return 'En progreso';
      case 'IN_PROGRESS':
        return 'Resuelto';
      default:
        return current;
    }
  }
}
