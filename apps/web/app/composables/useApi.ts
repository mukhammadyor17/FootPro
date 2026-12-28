export function useApi() {
  return useNuxtApp().$api;
}

/** HTTP-статус из ошибки $fetch / useAsyncData. */
export function errorStatus(error: unknown): number | undefined {
  const e = error as {
    statusCode?: number;
    status?: number;
    response?: { status?: number };
  } | null;
  return e?.statusCode ?? e?.status ?? e?.response?.status;
}

/** Для ответа 429: «Попробуйте через 3 мин». Срок — из заголовка Retry-After. */
export function retryAfterText(error: unknown): string {
  const headers = (error as { response?: { headers?: Headers } } | null)
    ?.response?.headers;
  const seconds = Number(headers?.get('retry-after'));
  if (!(seconds > 0)) return 'Попробуйте позже.';
  return seconds < 60
    ? `Попробуйте через ${Math.ceil(seconds)} с.`
    : `Попробуйте через ${Math.ceil(seconds / 60)} мин.`;
}
