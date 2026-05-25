import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'currencyCo', standalone: true })
export class CurrencyCoPipe implements PipeTransform {
  transform(value: number | null | undefined, currency = 'COP'): string {
    if (value == null || Number.isNaN(value)) {
      return '—';
    }
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0
    }).format(value);
  }
}
