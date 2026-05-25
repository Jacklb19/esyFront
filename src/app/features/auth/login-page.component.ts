import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TimeoutError, catchError, finalize, throwError, timeout } from 'rxjs';
import { AuthApiService } from '../../core/auth/auth-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { IconComponent } from '../../shared/components/icon.component';
import { FieldErrorComponent } from '../../shared/components/field-error.component';
import { FIGMA_ASSETS } from '../../shared/constants/figma-assets';
import { sanitizeEmail, sanitizePayload } from '../../shared/validation/input-sanitizer';
import { EsyValidators } from '../../shared/validation/esy-validators';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { dashboardPathForRole } from '../../shared/utils/permission.utils';

const LOGIN_TIMEOUT_MS = 20_000;

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconComponent, FieldErrorComponent],
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.scss'
})
export class LoginPageComponent {
  private readonly authApi = inject(AuthApiService);
  private readonly authState = inject(AuthStateService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly assets = FIGMA_ASSETS;
  loading = false;
  errorMessage = '';
  private failedAttempts = 0;
  private readonly maxAttempts = 5;

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, EsyValidators.email()]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]]
  });

  onSubmit(): void {
    this.errorMessage = '';
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.failedAttempts >= this.maxAttempts) {
      this.errorMessage = 'Demasiados intentos fallidos. Espera unos minutos antes de reintentar.';
      return;
    }

    const raw = this.form.getRawValue();
    const payload = sanitizePayload({
      email: sanitizeEmail(raw.email),
      password: raw.password
    });

    this.loading = true;
    this.authApi
      .login(payload)
      .pipe(
        timeout(LOGIN_TIMEOUT_MS),
        catchError((error) => {
          if (error instanceof TimeoutError) {
            return throwError(() => ({
              status: 0,
              message: 'TIMEOUT'
            }));
          }
          return throwError(() => error);
        }),
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: () => {
          this.failedAttempts = 0;
          const user = this.authState.getCurrentUser();
          const path = user ? dashboardPathForRole(user.role) : '/dashboard';
          void this.router.navigateByUrl(path);
        },
        error: (error) => {
          this.failedAttempts += 1;
          this.errorMessage = this.resolveLoginError(error);
          this.form.controls.password.reset();
        }
      });
  }

  private resolveLoginError(error: unknown): string {
    if (error && typeof error === 'object' && 'message' in error) {
      if (error.message === 'TIMEOUT') {
        return 'El servidor no respondió a tiempo. Verifica que el backend esté en marcha (puerto 8080).';
      }
    }
    if (error instanceof Error && error.message === 'INVALID_TOKEN_RESPONSE') {
      return 'Respuesta de autenticación inválida. Verifica que el backend esté actualizado.';
    }
    return mapApiError(error);
  }
}
