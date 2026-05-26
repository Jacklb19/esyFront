import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, finalize, of } from 'rxjs';
import { AuthApiService } from '../../core/auth/auth-api.service';
import { IconComponent } from '../../shared/components/icon.component';
import { FieldErrorComponent } from '../../shared/components/field-error.component';
import { FIGMA_ASSETS } from '../../shared/constants/figma-assets';
import { sanitizeEmail } from '../../shared/validation/input-sanitizer';
import { EsyValidators } from '../../shared/validation/esy-validators';
import { mapApiError } from '../../shared/utils/api-error.mapper';

@Component({
  selector: 'app-forgot-password-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconComponent, FieldErrorComponent],
  templateUrl: './forgot-password-page.component.html',
  styleUrl: './login-page.component.scss'
})
export class ForgotPasswordPageComponent {
  private readonly authApi = inject(AuthApiService);
  private readonly fb = inject(FormBuilder);

  readonly assets = FIGMA_ASSETS;
  loading = false;
  successMessage = '';
  errorMessage = '';

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, EsyValidators.email()]]
  });

  onSubmit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const email = sanitizeEmail(this.form.getRawValue().email);

    this.loading = true;
    this.authApi
      .forgotPassword(email)
      .pipe(
        catchError((error) => {
          this.errorMessage = mapApiError(error);
          return of(null);
        }),
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe((res) => {
        if (res !== null) {
          this.successMessage = 'El correo de recuperación ha sido enviado con éxito. Revisa tu bandeja de entrada.';
        }
      });
  }
}
