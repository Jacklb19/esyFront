import { Component, inject } from '@angular/core';
import { AuthStateService } from '../../core/auth/auth-state.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  templateUrl: './topbar.component.html',
  styleUrl: './topbar.component.scss'
})
export class TopbarComponent {
  readonly authState = inject(AuthStateService);
}
