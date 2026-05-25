import { Component, Input } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { getControlErrorMessage } from '../validation/esy-validators';

@Component({
  selector: 'app-field-error',
  standalone: true,
  template: `
    @if (message) {
      <span class="field-error" role="alert">{{ message }}</span>
    }
  `,
  styles: `
    .field-error {
      display: block;
      margin-top: 0.25rem;
      font-size: 0.8rem;
      color: var(--color-danger, #dc2626);
    }
  `
})
export class FieldErrorComponent {
  @Input() control: AbstractControl | null = null;
  @Input() customMessage = '';

  get message(): string {
    if (this.customMessage) {
      return this.customMessage;
    }
    if (!this.control || !this.control.invalid || !(this.control.dirty || this.control.touched)) {
      return '';
    }
    return getControlErrorMessage(this.control.errors);
  }
}
