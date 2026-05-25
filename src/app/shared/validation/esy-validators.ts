import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { MAX_LENGTH, PATTERNS } from './validation.constants';
import { containsDangerousPattern } from './input-sanitizer';

export function safeTextValidator(maxLen: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = (control.value ?? '').toString();
    if (!value) {
      return null;
    }
    if (value.length > maxLen) {
      return { maxLength: { requiredLength: maxLen, actualLength: value.length } };
    }
    if (containsDangerousPattern(value)) {
      return { unsafe: true };
    }
    if (!PATTERNS.safeText.test(value)) {
      return { invalidChars: true };
    }
    return null;
  };
}

export function emailValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = (control.value ?? '').toString().trim();
    if (!value) {
      return null;
    }
    if (!PATTERNS.email.test(value) || value.length > MAX_LENGTH.email) {
      return { email: true };
    }
    if (containsDangerousPattern(value)) {
      return { unsafe: true };
    }
    return null;
  };
}

export function phoneValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = (control.value ?? '').toString().trim();
    if (!value) {
      return null;
    }
    if (!PATTERNS.phone.test(value)) {
      return { phone: true };
    }
    return null;
  };
}

export function passwordStrengthValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = (control.value ?? '').toString();
    if (!value) {
      return null;
    }
    if (!PATTERNS.password.test(value)) {
      return { passwordStrength: true };
    }
    return null;
  };
}

export function matchFieldsValidator(otherControlName: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const parent = control.parent;
    if (!parent) {
      return null;
    }
    const other = parent.get(otherControlName);
    if (!other) {
      return null;
    }
    return control.value === other.value ? null : { mismatch: true };
  };
}

export function positiveNumberValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = Number(control.value);
    if (control.value === '' || control.value == null) {
      return null;
    }
    if (!Number.isFinite(value) || value <= 0) {
      return { positive: true };
    }
    return null;
  };
}

export function isoDateValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = (control.value ?? '').toString();
    if (!value) {
      return null;
    }
    if (!PATTERNS.isoDate.test(value)) {
      return { isoDate: true };
    }
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) {
      return { isoDate: true };
    }
    return null;
  };
}

export function paymentMonthValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = (control.value ?? '').toString();
    if (!value) {
      return null;
    }
    return PATTERNS.paymentMonth.test(value) ? null : { paymentMonth: true };
  };
}

export function getControlErrorMessage(errors: ValidationErrors | null): string {
  if (!errors) {
    return '';
  }
  if (errors['required']) {
    return 'Este campo es obligatorio.';
  }
  if (errors['email']) {
    return 'Ingresa un correo electrónico válido.';
  }
  if (errors['phone']) {
    return 'Ingresa un teléfono válido.';
  }
  if (errors['passwordStrength']) {
    return 'Mínimo 8 caracteres, con mayúscula, minúscula y número.';
  }
  if (errors['mismatch']) {
    return 'Los valores no coinciden.';
  }
  if (errors['unsafe'] || errors['invalidChars']) {
    return 'Contiene caracteres o contenido no permitido.';
  }
  if (errors['positive']) {
    return 'Debe ser un número mayor que cero.';
  }
  if (errors['isoDate']) {
    return 'Fecha inválida.';
  }
  if (errors['paymentMonth']) {
    return 'Use el formato AAAA-MM.';
  }
  if (errors['maxlength'] || errors['maxLength']) {
    return 'Texto demasiado largo.';
  }
  if (errors['minlength'] || errors['minLength']) {
    return 'Texto demasiado corto.';
  }
  return 'Valor inválido.';
}

export const EsyValidators = {
  required: Validators.required,
  email: emailValidator,
  phone: phoneValidator,
  password: passwordStrengthValidator,
  safeText: safeTextValidator,
  positive: positiveNumberValidator,
  isoDate: isoDateValidator,
  paymentMonth: paymentMonthValidator
};
