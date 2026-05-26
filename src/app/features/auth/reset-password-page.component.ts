import { Component, inject, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { catchError, finalize, of } from 'rxjs';
import { AuthApiService } from '../../core/auth/auth-api.service';
import { IconComponent } from '../../shared/components/icon.component';
import { FieldErrorComponent } from '../../shared/components/field-error.component';
import { FIGMA_ASSETS } from '../../shared/constants/figma-assets';
import { mapApiError } from '../../shared/utils/api-error.mapper';

const passwordMatchValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const newPassword = control.get('newPassword');
  const confirmPassword = control.get('confirmPassword');
  if (!newPassword || !confirmPassword) {
    return null;
  }
  return newPassword.value === confirmPassword.value ? null : { mismatch: true };
};

@Component({
  selector: 'app-reset-password-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconComponent, FieldErrorComponent],
  templateUrl: './reset-password-page.component.html',
  styleUrl: './login-page.component.scss'
})
export class ResetPasswordPageComponent implements OnInit {
  private readonly authApi = inject(AuthApiService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly assets = FIGMA_ASSETS;
  loading = false;
  successMessage = '';
  errorMessage = '';
  token = '';
  hasToken = false;

  readonly form = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
    confirmPassword: ['', [Validators.required]]
  }, { validators: [passwordMatchValidator] });

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.token = params['token'] || '';
      this.hasToken = !!this.token;
    });
  }

  onSubmit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.form.invalid || !this.hasToken) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = {
      token: this.token,
      newPassword: this.form.getRawValue().newPassword
    };

    this.loading = true;
    this.authApi
      .resetPassword(payload)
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
          this.successMessage = 'Tu contraseña ha sido restablecida con éxito. Serás redirigido al inicio de sesión en unos segundos...';
          setTimeout(() => {
            void this.router.navigate(['/login']);
          }, 3500);
        }
      });
  }
}
