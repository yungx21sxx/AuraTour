export function serializeUnknown(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }

  if (value === null || value === undefined) {
    return '';
  }

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'object' && error !== null) {
    const maybeError = error as Record<string, unknown>;
    const statusMessage =
      maybeError.statusMessage ?? maybeError.message ?? maybeError.statusText ?? maybeError.data;

    const serialized = serializeUnknown(statusMessage);
    if (serialized) {
      return serialized;
    }
  }

  return serializeUnknown(error) || 'Неизвестная ошибка';
}

export function createAbortError(message = 'Выгрузка цен остановлена пользователем') {
  const error = new Error(message);
  error.name = 'AbortError';
  return error;
}

export function isAbortError(error: unknown) {
  if (error instanceof Error) {
    return error.name === 'AbortError' || error.message === 'The operation was aborted';
  }

  return false;
}

export function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw createAbortError(typeof signal.reason === 'string' ? signal.reason : undefined);
  }
}
