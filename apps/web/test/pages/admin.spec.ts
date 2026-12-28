import type { AdminStadium, AdminUser, UserRole } from '@footpro/shared';
import { mountSuspended } from '@nuxt/test-utils/runtime';
import { flushPromises, type VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../app/app.vue';
import { endpoint, type Call } from '../helpers/api';

const calls: Call[] = [];
let role: UserRole;
let stadium: AdminStadium;
let user: AdminUser;

endpoint(calls, 'GET', '/api/auth/me', () => ({
  id: 'a1',
  email: 'a@a.kz',
  username: 'super_admin',
  role,
}));
endpoint(calls, 'GET', '/api/admin/stadiums', () => [stadium]);
endpoint(calls, 'GET', '/api/admin/users', () => [user]);
endpoint(calls, 'GET', '/api/stadiums/me', () => null);
endpoint(calls, 'GET', '/api/fields', () => []);
endpoint(calls, 'GET', '/api/bookings', () => []);
endpoint(calls, 'PATCH', '/api/stadiums/s1/approve', () => {
  stadium = { ...stadium, status: 'approved' };
  return {};
});
endpoint(calls, 'PATCH', '/api/stadiums/s1/reject', () => {
  stadium = { ...stadium, status: 'rejected' };
  return {};
});
endpoint(calls, 'PATCH', '/api/admin/users/u1/block', () => {
  user = { ...user, blockedAt: '2026-12-28T10:00:00.000Z' };
  return {};
});

const text = () => document.body.textContent ?? '';
const button = (label: string, root: ParentNode = document) =>
  [...root.querySelectorAll('button')].find(
    (b) => b.textContent?.trim() === label
  );
const shown = (value: string) =>
  vi.waitFor(() => expect(text()).toContain(value));
const patches = () => calls.filter((c) => c.method === 'PATCH');

let wrapper: VueWrapper;
const open = async (route: string) => {
  wrapper = await mountSuspended(App, { route, attachTo: document.body });
};

beforeEach(() => {
  role = 'super_admin';
  stadium = {
    id: 's1',
    name: 'Новая арена',
    address: 'ул. 1',
    district: 'turan',
    description: null,
    phone: '77011234567',
    photoUrl: null,
    status: 'pending',
    rejectionReason: null,
    fieldsCount: 2,
    manager: { id: 'u1', email: 'm@m.kz', username: 'mgr', isBlocked: false },
    createdAt: '2026-12-01T00:00:00.000Z',
  };
  user = {
    id: 'u1',
    email: 'm@m.kz',
    username: 'mgr',
    blockedAt: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    stadium: { id: 's1', name: 'Новая арена', status: 'pending' },
  };
  useAuthStore().reset();
  calls.length = 0;
});
afterEach(() => {
  wrapper.unmount();
  document.body.innerHTML = '';
});

describe('админка', () => {
  it('менеджера уводит в его кабинет', async () => {
    role = 'stadium_manager';
    await open('/admin');
    await vi.waitFor(() => expect(useRoute().path).toBe('/cabinet'));
  });

  it('одобряет стадион в одно нажатие', async () => {
    await open('/admin');
    await shown('m@m.kz');
    button('Одобрить')!.click();
    await shown('Все стадионы проверены');
    expect(patches().map((c) => c.url)).toEqual(['/api/stadiums/s1/approve']);
  });

  it('не отклоняет без причины', async () => {
    await open('/admin');
    await shown('m@m.kz');
    button('Отклонить')!.click();
    await vi.waitFor(() =>
      expect(document.querySelector('[role=dialog] textarea')).toBeTruthy()
    );
    const dialog = document.querySelector('[role=dialog]')!;
    button('Отклонить', dialog)!.click();
    await shown('Напишите, что нужно исправить');
    expect(patches()).toHaveLength(0);

    const textarea = dialog.querySelector('textarea')!;
    textarea.value = ' Уточните адрес ';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    await flushPromises();
    button('Отклонить', dialog)!.click();
    await vi.waitFor(() =>
      expect(patches()).toEqual([
        {
          method: 'PATCH',
          url: '/api/stadiums/s1/reject',
          body: { reason: 'Уточните адрес' },
        },
      ])
    );
    await shown('Все стадионы проверены');
  });

  it('блокирует менеджера', async () => {
    await open('/admin/users');
    await shown('«Новая арена», на проверке');
    button('Заблокировать')!.click();
    await vi.waitFor(() => expect(button('Разблокировать')).toBeTruthy());
    expect(patches()[0]!.url).toBe('/api/admin/users/u1/block');
  });
});
