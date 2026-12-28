/**
 * Прокси /api/** → NestJS. Браузер и SSR ходят на тот же origin — CORS на бэке не нужен,
 * префикс /api у них общий, заголовки (в т.ч. Authorization для кабинета менеджера) пробрасываются как есть.
 * Адрес бэка — NUXT_API_UPSTREAM (по умолчанию http://localhost:3001).
 */
export default defineEventHandler((event) => {
  const { apiUpstream } = useRuntimeConfig(event);
  const target = `${apiUpstream.replace(/\/$/, '')}${event.path}`;
  return proxyRequest(event, target);
});
