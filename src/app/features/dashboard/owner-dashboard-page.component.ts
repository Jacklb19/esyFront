import { Component } from '@angular/core';
import { AdminDashboardPageComponent } from './admin-dashboard-page.component';

/** Thin wrapper: owner dashboard reuses admin/owner portfolio logic. */
@Component({
  selector: 'app-owner-dashboard-page',
  standalone: true,
  imports: [AdminDashboardPageComponent],
  template: '<app-admin-dashboard-page />'
})
export class OwnerDashboardPageComponent {}
