/**
 * Единый $fetch-клиент. 403 обрабатывается здесь централизованно:
 * фронтовые guard'ы — это UX, реальная проверка прав всегда на бэке.
 * 401 у вошедшего пользователя — сессия закончилась: на страницу входа.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const config = useRuntimeConfig();

  const api = $fetch.create({
    baseURL: config.public.apiBase,
    onResponseError({ request, response }) {
      if (response.status === 401 && import.meta.client) {
        nuxtApp.runWithContext(() => {
          const auth = useAuthStore();
          if (!auth.user) return;
          auth.reset();
          return navigateTo({
            path: '/login',
            query: { next: useRoute().fullPath },
          });
        });
      }
      // 403 на входе — аккаунт заблокирован, страница объясняет это сама.
      if (
        response.status === 403 &&
        import.meta.client &&
        !String(request).endsWith('/auth/login')
      ) {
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
