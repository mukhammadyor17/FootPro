/**
 * Прокси /api/** → NestJS. Браузер и SSR ходят на тот же origin — CORS на бэке не нужен,
 * префикс /api у них общий, заголовки (в т.ч. cookie входа) пробрасываются как есть.
 * Адрес бэка — NUXT_API_UPSTREAM (по умолчанию http://localhost:3001).
 */
export default defineEventHandler((event) => {
  const { apiUpstream } = useRuntimeConfig(event);
  const target = `${apiUpstream.replace(/\/$/, '')}${event.path}`;
  // Как обычный прокси, дописываем адрес клиента последним: по нему API считает лимиты.
  const forwardedFor = appendForwardedFor(
    getRequestHeader(event, 'x-forwarded-for'),
    event.node.req.socket?.remoteAddress
  );
  return proxyRequest(
    event,
    target,
    forwardedFor ? { headers: { 'x-forwarded-for': forwardedFor } } : {}
  );
});
