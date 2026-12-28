import type { CookieOptions, Request } from 'express';

export const SESSION_COOKIE = 'footpro_session';
/** Срок и JWT, и cookie. */
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

/**
 * httpOnly — скрипты страницы токен не прочитают; SameSite=Lax — чужой сайт не отправит
 * с ним POST/PATCH/DELETE. COOKIE_SECURE=true на сервере с HTTPS.
 */
export function sessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/api',
  };
}

export function readSessionCookie(req: Request): string | null {
  const prefix = `${SESSION_COOKIE}=`;
  const pair = (req.headers?.cookie ?? '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return pair ? pair.slice(prefix.length) : null;
}
