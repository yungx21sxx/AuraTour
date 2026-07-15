import { useNotificationStore } from '../notifications/useNotifications';

type ApiAlertOptions = {
  alerts?: boolean | { error?: boolean; success?: boolean };
  successMessege?: string;
  errorMessage?: string;
};

type NuxtFetchOptions = NonNullable<Parameters<typeof $fetch>[1]>;

export type ApiOptions = NuxtFetchOptions & ApiAlertOptions;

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

function resolveErrorMessage(options: ApiAlertOptions, error: unknown) {
  if (options.errorMessage) {
    return options.errorMessage;
  }

  const readMessage = (value: unknown) => {
    if (!value || typeof value !== 'object') {
      return null;
    }

    const record = value as { statusMessage?: unknown; message?: unknown };
    const message =
      typeof record.statusMessage === 'string' && record.statusMessage.trim()
        ? record.statusMessage
        : typeof record.message === 'string' && record.message.trim()
          ? record.message
          : null;

    return message;
  };

  const payload =
    error && typeof error === 'object' ? (error as { data?: unknown }).data : undefined;

  return readMessage(payload) ?? readMessage(error) ?? 'Не удалось выполнить операцию';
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

export async function apiFetch<T>(request: string, options?: ApiOptions) {
  const {
    alerts,
    successMessege,
    errorMessage,
    headers: inputHeaders,
    ...fetchOptions
  } = options ?? {};
  const alertFlags = resolveAlertFlags(alerts);

  try {
    const response = await $fetch<T>(request, {
      headers: resolveRequestHeaders(inputHeaders),
      ...fetchOptions,
    });

    if (alertFlags.success) {
      const notificationStore = getNotificationStore();
      notificationStore?.success(successMessege ?? 'Операция выполнена успешно');
    }

    return response;
  } catch (error) {
    if (alertFlags.error) {
      const notificationStore = getNotificationStore();
      notificationStore?.error(
        resolveErrorMessage({ alerts, successMessege, errorMessage }, error),
      );
    }

    throw error;
  }
}
