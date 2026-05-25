import { HttpErrorResponse } from '@angular/common/http';

const SENSITIVE_PATTERNS =
  /(sql|syntax|exception|stack|trace|jdbc|hibernate|postgres|mysql|oracle|root cause|at \w+\.)/i;

function isSafeClientMessage(message: string): boolean {
  const trimmed = message.trim();
  if (!trimmed || trimmed.length > 200) {
    return false;
  }
  if (SENSITIVE_PATTERNS.test(trimmed)) {
    return false;
  }
  if (/<[^>]+>/.test(trimmed)) {
    return false;
  }
  return true;
}

export function mapApiError(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'Ocurrió un error inesperado. Intenta de nuevo.';
  }

  if (error.status === 0) {
    return 'No se pudo conectar con el servidor.';
  }

  const body = error.error;

  if (typeof body === 'string' && isSafeClientMessage(body)) {
    return body;
  }

  if (body && typeof body === 'object') {
    const message = body['message'];
    if (typeof message === 'string' && isSafeClientMessage(message)) {
      if (message === 'Unexpected error' || message === 'Bad credentials') {
        return 'Correo o contraseña incorrectos.';
      }
      return message;
    }
    const details = body['details'];
    if (Array.isArray(details)) {
      const detailText = details.find((d): d is string => typeof d === 'string');
      if (detailText?.includes('Bad credentials')) {
        return 'Correo o contraseña incorrectos.';
      }
    }
    const errors = body['errors'];
    if (Array.isArray(errors)) {
      const safe = errors
        .filter((e): e is string => typeof e === 'string' && isSafeClientMessage(e))
        .slice(0, 3);
      if (safe.length > 0) {
        return safe.join('. ');
      }
    }
  }

  switch (error.status) {
    case 400:
      return 'Los datos enviados no son válidos.';
    case 401:
      return 'Credenciales inválidas o sesión expirada.';
    case 403:
      return 'No tienes permisos para esta acción.';
    case 404:
      return 'El recurso solicitado no existe.';
    case 409:
      return 'La operación entra en conflicto con el estado actual.';
    case 413:
      return 'El archivo es demasiado grande.';
    case 422:
      return 'Revisa los campos del formulario.';
    case 429:
      return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.';
    case 500:
    case 502:
    case 503:
      return 'Error en el servidor. Intenta más tarde.';
    default:
      return 'Ocurrió un error al procesar la solicitud.';
  }
}
