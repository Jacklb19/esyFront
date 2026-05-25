import { DANGEROUS_INPUT, MAX_LENGTH } from './validation.constants';

export function containsDangerousPattern(value: string): boolean {
  return DANGEROUS_INPUT.test(value);
}

/** Trim, collapse whitespace, enforce max length, strip control chars. */
export function sanitizeText(value: string, maxLen: number): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeEmail(value: string): string {
  return sanitizeText(value.toLowerCase(), MAX_LENGTH.email);
}

export function sanitizePhone(value: string): string {
  return value.replace(/[^\d+\s-]/g, '').trim().slice(0, MAX_LENGTH.phone);
}

export function parsePositiveInt(value: string | null | undefined): number | null {
  if (value == null || value.trim() === '') {
    return null;
  }
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0 || n > Number.MAX_SAFE_INTEGER) {
    return null;
  }
  return n;
}

export function sanitizeFileName(name: string): string {
  const base = name.replace(/[/\\<>:"|?*]/g, '').trim();
  return base.slice(0, MAX_LENGTH.filename) || 'file';
}

/** Recursively sanitize string fields in API payloads. */
export function sanitizePayload<T extends Record<string, unknown>>(payload: T): T {
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(payload)) {
    if (typeof val === 'string') {
      out[key] = sanitizeText(val, MAX_LENGTH.description);
    } else if (Array.isArray(val)) {
      out[key] = val.map((item) =>
        typeof item === 'object' && item !== null && !Array.isArray(item)
          ? sanitizePayload(item as Record<string, unknown>)
          : typeof item === 'string'
            ? sanitizeText(item, MAX_LENGTH.description)
            : item
      );
    } else if (typeof val === 'object' && val !== null) {
      out[key] = sanitizePayload(val as Record<string, unknown>);
    } else {
      out[key] = val;
    }
  }
  return out as T;
}

export function assertNoDangerousPatterns(fields: Record<string, string>): string | null {
  for (const [label, value] of Object.entries(fields)) {
    if (value && containsDangerousPattern(value)) {
      return `El campo "${label}" contiene caracteres o palabras no permitidos.`;
    }
  }
  return null;
}
