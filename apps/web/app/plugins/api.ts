/**
 * Единый $fetch-клиент. 403 обрабатывается здесь централизованно:
 * фронтовые guard'ы — это UX, реальная проверка прав всегда на бэке.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const config = useRuntimeConfig();

  const api = $fetch.create({
    baseURL: config.public.apiBase,
    onResponseError({ response }) {
      if (response.status === 403 && import.meta.client) {
        nuxtApp.runWithContext(() => {
          useToast().add({
            title: 'Нет доступа',
            description: 'У вашей роли нет прав на это действие.',
            color: 'error',
            icon: 'i-lucide-shield-x',
          });
        });
      }
    },
  });

  return { provide: { api } };
});
