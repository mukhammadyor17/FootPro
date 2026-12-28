/** Страницы админки. Это UX: права проверяет бэк на каждом запросе. */
export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuthStore();
  await auth.load();
  if (!auth.user) {
    return navigateTo({ path: '/login', query: { next: to.fullPath } });
  }
  if (auth.user.mustChangePassword) return navigateTo('/password');
  if (auth.user.role !== 'super_admin') {
    return navigateTo(homeFor(auth.user.role));
  }
});
