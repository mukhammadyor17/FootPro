import { describe, expect, it } from 'vitest';
import { appendForwardedFor } from '../../server/utils/forwarded-for';

describe('appendForwardedFor', () => {
  it('адрес подключившегося — всегда последний', () => {
    expect(appendForwardedFor(undefined, '10.0.0.1')).toBe('10.0.0.1');
    expect(appendForwardedFor('1.1.1.1', '10.0.0.1')).toBe('1.1.1.1, 10.0.0.1');
  });

  it('без адреса (внутренний запрос SSR) заголовок не меняется', () => {
    expect(appendForwardedFor('1.1.1.1', undefined)).toBe('1.1.1.1');
    expect(appendForwardedFor(undefined, undefined)).toBeUndefined();
  });
});
