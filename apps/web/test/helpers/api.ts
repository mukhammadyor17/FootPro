import { registerEndpoint } from '@nuxt/test-utils/runtime';
import { createError, readBody, setResponseHeader, type H3Event } from 'h3';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';
export interface Call {
  method: Method;
  url: string;
  body?: unknown;
}

/** Подмена эндпоинта с записью вызовов. */
export function endpoint(
  calls: Call[],
  method: Method,
  url: string,
  reply: (event: H3Event) => unknown
) {
  registerEndpoint(url, {
    method,
    handler: async (event) => {
      const body =
        method === 'GET' || method === 'DELETE'
          ? undefined
          : await readBody(event).catch(() => undefined);
      calls.push({ method, url, body });
      return reply(event);
    },
  });
}

export const fail = (statusCode: number) => {
  throw createError({ statusCode });
};

/** 429, как у API: срок — в Retry-After. */
export const tooMany = (event: H3Event, seconds: number) => {
  setResponseHeader(event, 'Retry-After', seconds);
  return fail(429);
};
