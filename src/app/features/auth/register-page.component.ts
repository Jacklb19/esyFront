import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthApiService } from '../../core/auth/auth-api.service';
import { UserRole } from '../../core/models/user-role.model';
import { IconComponent } from '../../shared/components/icon.component';
import { FieldErrorComponent } from '../../shared/components/field-error.component';
import { FIGMA_ASSETS } from '../../shared/constants/figma-assets';
import {
  assertNoDangerousPatterns,
  sanitizeEmail,
  sanitizePhone,
  sanitizePayload,
  sanitizeText
} from '../../shared/validation/input-sanitizer';
import { MAX_LENGTH } from '../../shared/validation/validation.constants';
import { EsyValidators, matchFieldsValidator } from '../../shared/validation/esy-validators';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { userRoleLabel } from '../../shared/utils/status-labels';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconComponent, FieldErrorComponent],
  templateUrl: './register-page.component.html',
  styleUrl: './register-page.component.scss'
})
export class RegisterPageComponent {
  private readonly authApi = inject(AuthApiService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly assets = FIGMA_ASSETS;
  readonly roles: UserRole[] = ['TENANT', 'OWNER'];

  roleLabel(role: UserRole): string {
    return userRoleLabel(role);
  }


  loading = false;
  errorMessage = '';
  successMessage = '';

  readonly form = this.fb.nonNullable.group({
    fullName: [
      '',
      [Validators.required, Validators.minLength(2), EsyValidators.safeText(MAX_LENGTH.fullName)]
    ],
    email: ['', [Validators.required, EsyValidators.email()]],
    phone: ['', [Validators.required, EsyValidators.phone()]],
    role: ['TENANT' as UserRole, Validators.required],
    password: ['', [Validators.required, EsyValidators.password()]],
    confirmPassword: ['', [Validators.required, matchFieldsValidator('password')]]
  });

  onSubmit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const fields = {
      Nombre: raw.fullName,
      Email: raw.email,
      Teléfono: raw.phone
    };
    const danger = assertNoDangerousPatterns(fields);
    if (danger) {
      this.errorMessage = danger;
      return;
    }

    const payload = sanitizePayload({
      fullName: sanitizeText(raw.fullName, MAX_LENGTH.fullName),
      email: sanitizeEmail(raw.email),
      phone: sanitizePhone(raw.phone),
      password: raw.password,
      role: raw.role
    });

    this.loading = true;
    this.authApi.register(payload).subscribe({
      next: () => {
        this.loading = false;
        this.successMessage = 'Cuenta creada. Inicia sesión para continuar.';
        this.form.reset({ role: 'TENANT' });
        setTimeout(() => this.router.navigate(['/login']), 1200);
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }
}
