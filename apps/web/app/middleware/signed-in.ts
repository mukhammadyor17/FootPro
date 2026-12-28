/** Любой вошедший, в том числе с временным паролем. */
export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuthStore();
  await auth.load();
  if (!auth.user) {
    return navigateTo({ path: '/login', query: { next: to.fullPath } });
  }
});
