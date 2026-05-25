import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { UsersApiService } from '../../core/services/users-api.service';
import { FieldErrorComponent } from '../../shared/components/field-error.component';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import {
  assertNoDangerousPatterns,
  sanitizeEmail,
  sanitizePayload,
  sanitizePhone,
  sanitizeText
} from '../../shared/validation/input-sanitizer';
import { MAX_LENGTH } from '../../shared/validation/validation.constants';
import { EsyValidators } from '../../shared/validation/esy-validators';
import { userRoleLabel } from '../../shared/utils/status-labels';


@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [ReactiveFormsModule, FieldErrorComponent],
  templateUrl: './profile-page.component.html',
  styleUrl: './profile-page.component.scss'
})
export class ProfilePageComponent implements OnInit {
  private readonly usersApi = inject(UsersApiService);
  private readonly authState = inject(AuthStateService);
  private readonly fb = inject(FormBuilder);

  loading = false;
  saving = false;
  errorMessage = '';
  successMessage = '';

  readonly form = this.fb.nonNullable.group({
    role: [{ value: '', disabled: true }],
    fullName: [
      '',
      [Validators.required, Validators.minLength(2), EsyValidators.safeText(MAX_LENGTH.fullName)]
    ],
    email: ['', [Validators.required, EsyValidators.email()]],
    phone: ['', EsyValidators.phone()]
  });

  ngOnInit(): void {
    const user = this.authState.getCurrentUser();
    if (user) {
      this.patchForm(user);
      return;
    }
    this.loading = true;
    this.authState.currentUser$.subscribe((user) => {
      if (user) {
        this.patchForm(user);
        this.loading = false;
      }
    });
  }

  private patchForm(user: {
    fullName: string;
    email: string;
    phone: string;
    role: string;
  }): void {
    this.form.patchValue({
      role: userRoleLabel(user.role as any),
      fullName: user.fullName,
      email: user.email,
      phone: user.phone ?? ''
    });
  }

  onSubmit(): void {
    const user = this.authState.getCurrentUser();
    if (!user?.id) {
      this.errorMessage = 'No hay sesión activa.';
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const fullName = this.form.controls.fullName.value;
    const email = this.form.controls.email.value;
    const phone = this.form.controls.phone.value;

    const danger = assertNoDangerousPatterns({
      Nombre: fullName,
      Email: email,
      Teléfono: phone
    });
    if (danger) {
      this.errorMessage = danger;
      return;
    }

    const payload = sanitizePayload({
      fullName: sanitizeText(fullName, MAX_LENGTH.fullName),
      email: sanitizeEmail(email),
      phone: sanitizePhone(phone)
    });

    this.saving = true;
    this.usersApi.updateProfile(user.id, payload).subscribe({
      next: (updated) => {
        this.authState.setCurrentUser(updated);
        this.patchForm(updated);
        this.saving = false;
        this.successMessage = 'Perfil actualizado correctamente.';
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = mapApiError(error);
      }
    });
  }
}
