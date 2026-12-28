import type { Request } from 'express';
import { readSessionCookie } from './session-cookie';

const req = (cookie?: string) => ({ headers: { cookie } }) as Request;

describe('readSessionCookie', () => {
  it('находит токен среди других cookie', () => {
    expect(readSessionCookie(req('a=1; footpro_session=x.y.z; b=2'))).toBe(
      'x.y.z',
    );
  });

  it('null без cookie и при похожем имени', () => {
    expect(readSessionCookie(req())).toBeNull();
    expect(readSessionCookie(req('not_footpro_session=x'))).toBeNull();
  });
});
