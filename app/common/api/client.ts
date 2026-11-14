import { FetchError } from 'ofetch';
import { useNotificationStore } from '../notifications/useNotifications';

const GENERIC_STATUS_MESSAGE = 'Server Error';

type ApiAlertOptions = {
  alerts?: boolean | { error?: boolean; success?: boolean };
  successMessege?: string;
  errorMessage?: string;
};

type NuxtFetchOptions = NonNullable<Parameters<typeof $fetch>[1]>;

export type ApiOptions = NuxtFetchOptions & ApiAlertOptions;

type NitroErrorBody<T = unknown> = {
  url?: string;
  statusCode?: number;
  statusMessage?: string;
  message?: string;
  data?: T;
  stack?: string[];
};

export class ApiError<T = unknown> extends Error {
  readonly error = true as const;
  readonly url: string;
  readonly statusCode: number;
  readonly statusMessage: string;
  readonly data?: T;

  constructor(
    body: NitroErrorBody<T>,
    options?: {
      cause?: unknown;
    },
  ) {
    const statusMessage =
      meaningfulText(body.statusMessage) ?? meaningfulText(body.message) ?? GENERIC_STATUS_MESSAGE;
    const message = meaningfulText(body.message) ?? statusMessage;

    super(message, options);
    this.name = 'ApiError';
    this.url = body.url ?? '';
    this.statusCode = body.statusCode ?? 500;
    this.statusMessage = statusMessage;
    this.data = body.data;

    if (body.stack?.length) {
      this.stack = body.stack.join('\n');
    }
  }
}

function meaningfulText(value: unknown) {
  if (typeof value !== 'string') {
    return undefined;
  }

  const text = value.trim();
  if (!text || text === GENERIC_STATUS_MESSAGE) {
    return undefined;
  }

  return text;
}

function readStack(value: unknown) {
  if (!Array.isArray(value)) {
    return undefined;
  }

  const lines = value.filter((line): line is string => typeof line === 'string' && !!line.trim());
  return lines.length ? lines : undefined;
}

function readNitroBody(value: unknown): NitroErrorBody | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const record = value as Record<string, unknown>;
  const looksLikeNitroError =
    record.error === true ||
    typeof record.statusCode === 'number' ||
    typeof record.statusMessage === 'string';

  if (!looksLikeNitroError) {
    return null;
  }

  return {
    url: typeof record.url === 'string' ? record.url : undefined,
    statusCode: typeof record.statusCode === 'number' ? record.statusCode : undefined,
    statusMessage: typeof record.statusMessage === 'string' ? record.statusMessage : undefined,
    message: typeof record.message === 'string' ? record.message : undefined,
    data: record.data,
    stack: readStack(record.stack),
  };
}

function isFetchError(error: unknown): error is FetchError {
  return error instanceof FetchError || (error instanceof Error && error.name === 'FetchError');
}

function toApiError(error: unknown, request: string) {
  if (error instanceof ApiError) {
    return error;
  }

  if (isFetchError(error)) {
    const body = readNitroBody(error.data);

    return new ApiError(
      {
        url: body?.url || request,
        statusCode: body?.statusCode ?? error.statusCode ?? error.status,
        statusMessage: body?.statusMessage ?? error.statusMessage ?? error.statusText,
        message: body?.message,
        data: body ? body.data : error.data,
        stack: body?.stack,
      },
      { cause: error },
    );
  }

  if (error instanceof Error) {
    return new ApiError(
      {
        url: request,
        message: error.message,
        statusMessage: error.message,
      },
      { cause: error },
    );
  }

  return new ApiError({
    url: request,
    message: 'Не удалось выполнить операцию',
    statusMessage: 'Не удалось выполнить операцию',
  });
}

function mergeHeaders(
  baseHeaders?: HeadersInit | null,
  overrideHeaders?: HeadersInit | null,
): HeadersInit | undefined {
  if (!baseHeaders && !overrideHeaders) {
    return undefined;
  }

  const headers = new Headers(baseHeaders ?? undefined);

  if (overrideHeaders) {
    new Headers(overrideHeaders).forEach((value, key) => {
      headers.set(key, value);
    });
  }

  return headers;
}

function resolveRequestHeaders(inputHeaders?: NuxtFetchOptions['headers']) {
  if (!import.meta.server) {
    return inputHeaders;
  }

  return mergeHeaders(useRequestHeaders(['cookie']), inputHeaders);
}

function getNotificationStore() {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return useNotificationStore();
  } catch {
    return null;
  }
}

function readDataMessage(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }

  const record = value as { statusMessage?: unknown; message?: unknown };
  return meaningfulText(record.statusMessage) ?? meaningfulText(record.message);
}

function readPayloadMessages(data: unknown) {
  if (Array.isArray(data)) {
    return data.flatMap((item) => {
      if (!item || typeof item !== 'object' || !('message' in item)) {
        return [];
      }

      const message = item.message;
      return typeof message === 'string' && message.trim() ? [message.trim()] : [];
    });
  }

  if (!data || typeof data !== 'object' || !('message' in data)) {
    return [];
  }

  const message = data.message;
  return typeof message === 'string' && message.trim() ? [message.trim()] : [];
}

export function readApiErrorMessages(error: unknown, fallback: string) {
  if (!(error instanceof ApiError)) {
    return [fallback];
  }

  const payloadMessages = readPayloadMessages(error.data);
  if (payloadMessages.length) {
    return payloadMessages;
  }

  return [error.message || fallback];
}

export function readApiErrorMessage(error: unknown, fallback: string) {
  return readApiErrorMessages(error, fallback).join('\n');
}

function resolveErrorMessage(options: ApiAlertOptions, error: ApiError) {
  if (options.errorMessage) {
    return options.errorMessage;
  }

  return (
    meaningfulText(error.message) ??
    meaningfulText(error.statusMessage) ??
    readDataMessage(error.data) ??
    'Не удалось выполнить операцию'
  );
}

function resolveAlertFlags(alerts: ApiAlertOptions['alerts']) {
  if (typeof alerts === 'boolean') {
    return {
      error: alerts,
      success: alerts,
    };
  }

  return {
    error: alerts?.error ?? false,
    success: alerts?.success ?? false,
  };
}

function logApiCall(method: string, request: string, error?: ApiError) {
  if (!import.meta.dev) {
    return;
  }

  if (!error) {
    console.info(`[api] ${method} ${request}`);
    return;
  }

  console.error(`[api] ${method} ${request} failed`, {
    statusCode: error.statusCode,
    statusMessage: error.statusMessage,
    message: error.message,
    url: error.url,
    data: error.data,
  });
}

export async function apiFetch<T = any>(request: string, options?: ApiOptions): Promise<T> {
  const {
    alerts,
    successMessege,
    errorMessage,
    headers: inputHeaders,
    ...fetchOptions
  } = options ?? {};
  const alertFlags = resolveAlertFlags(alerts);
  const method = String(fetchOptions.method ?? 'GET').toUpperCase();

  try {
    const response = await $fetch<T>(request, {
      headers: resolveRequestHeaders(inputHeaders),
      ...fetchOptions,
    });

    logApiCall(method, request);

    if (alertFlags.success) {
      const notificationStore = getNotificationStore();
      notificationStore?.success(successMessege ?? 'Операция выполнена успешно');
    }

    return response;
  } catch (error) {
    const apiError = toApiError(error, request);
    logApiCall(method, request, apiError);

    if (alertFlags.error) {
      const notificationStore = getNotificationStore();
      notificationStore?.error(
        resolveErrorMessage({ alerts, successMessege, errorMessage }, apiError),
      );
    }

    throw apiError;
  }
}
