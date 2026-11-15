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

const SERVER_FIELD_LABELS: Record<string, string> = {
  userName: 'Имя',
  userSurname: 'Фамилия',
  userPhone: 'Телефон',
  userEmail: 'Почта',
  checkIn: 'Заезд',
  checkOut: 'Выезд',
  adults: 'Взрослые',
  childrens: 'Дети',
  childrenAges: 'Возраст детей',
  totalPrice: 'Итого',
  prepay: 'Предоплата',
  nightsCount: 'Ночи',
  listingId: 'Объект',
  roomId: 'Номер',
  aleanRoomId: 'Номер',
  guests: 'Гости',
  name: 'Имя',
  surname: 'Фамилия',
  comment: 'Комментарий',
  status: 'Статус',
  cid: 'Отель',
};

function fieldLabel(path: unknown) {
  const raw =
    typeof path === 'string'
      ? path
      : Array.isArray(path)
        ? path.filter((part) => typeof part === 'string' || typeof part === 'number').join('.')
        : '';
  const parts = raw.split('.').filter((part) => part && !/^\d+$/.test(part));
  if (!parts.length) return undefined;
  return parts.map((part) => SERVER_FIELD_LABELS[part] ?? part).join(', ');
}

function readPayloadMessages(data: unknown, depth = 0): string[] {
  if (!data || depth > 4) return [];

  if (Array.isArray(data)) {
    return data.flatMap((item) => readPayloadMessages(item, depth + 1));
  }

  if (typeof data !== 'object') return [];

  const record = data as Record<string, unknown>;
  const message = meaningfulText(record.message) ?? meaningfulText(record.statusMessage);
  const lines: string[] = [];

  if (message) {
    const field = meaningfulText(record.field) ? fieldLabel(record.field) : fieldLabel(record.path);
    lines.push(field ? `${field}: ${message}` : message);
  }

  if (Array.isArray(record.issues)) lines.push(...readPayloadMessages(record.issues, depth + 1));
  if (Array.isArray(record.errors)) lines.push(...readPayloadMessages(record.errors, depth + 1));
  if (record.data && record.data !== data)
    lines.push(...readPayloadMessages(record.data, depth + 1));

  return [...new Set(lines)];
}

export function readApiErrorMessages(error: unknown, fallback: string) {
  if (!(error instanceof ApiError)) {
    return [fallback];
  }

  const lines = readPayloadMessages(error.data);
  const headline = meaningfulText(error.message);
  if (headline && !lines.includes(headline)) lines.unshift(headline);

  return lines.length ? lines : [fallback];
}

export function readApiErrorMessage(error: unknown, fallback: string) {
  return readApiErrorMessages(error, fallback).join('\n');
}

function resolveErrorMessage(options: ApiAlertOptions, error: ApiError) {
  if (options.errorMessage) {
    return options.errorMessage;
  }

  return readApiErrorMessages(error, 'Не удалось выполнить операцию').join('\n');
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
