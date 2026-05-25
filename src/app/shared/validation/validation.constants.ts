/** Max lengths aligned with typical backend constraints. */
export const MAX_LENGTH = {
  email: 254,
  password: 128,
  fullName: 120,
  phone: 20,
  address: 300,
  description: 2000,
  cancellationReason: 500,
  search: 100,
  filename: 255
} as const;

export const PATTERNS = {
  email: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  phone: /^\+?[0-9][0-9\s-]{6,18}[0-9]$/,
  password: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[^\s]{8,128}$/,
  safeText: /^[\p{L}\p{N}\s.,#°ºª\-_/()'"&:;@+!?]*$/u,
  paymentMonth: /^\d{4}-(0[1-9]|1[0-2])$/,
  isoDate: /^\d{4}-\d{2}-\d{2}$/
} as const;

/** Patterns that must never reach the API (defense in depth; backend must still parameterize). */
export const DANGEROUS_INPUT =
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|ALTER|CREATE|EXEC|EXECUTE|SCRIPT|JAVASCRIPT|ONLOAD|ONERROR)\b)|(<\s*\/?\s*script)|(--|\/\*|\*\/|;[\s]*$)|(\bOR\b\s+['"]?\d)/i;
