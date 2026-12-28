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
