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
  mustChangePassword: false,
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

endpoint(calls, 'GET', '/api/admin/summary', () => ({
  newApplications: 3,
  pendingStadiums: 1,
  approvedStadiums: 0,
  waitingBookings: 0,
  todayBookings: 0,
}));
endpoint(calls, 'GET', '/api/admin/applications', () => [
  {
    id: 'ap1',
    status: 'new',
    contactName: 'Ержан',
    phone: '+77011234567',
    stadiumName: 'Арена Туран',
    district: 'turan',
    comment: 'Перезвоните вечером',
    createdAt: '2026-12-28T10:00:00.000Z',
    processedAt: null,
  },
]);
endpoint(calls, 'POST', '/api/admin/stadiums', () => ({
  id: 's1',
  temporaryPassword: 'Temp23pass',
}));
endpoint(calls, 'GET', '/api/admin/stadiums/s1', () => stadium);
endpoint(calls, 'GET', '/api/admin/stadiums/s1/fields', () => []);
endpoint(calls, 'POST', '/api/admin/users', () => ({
  temporaryPassword: 'Temp23pass',
}));
endpoint(calls, 'POST', '/api/admin/users/u1/password', () => ({
  temporaryPassword: 'Reset45pass',
}));
endpoint(calls, 'GET', '/api/admin/bookings', () => [
  {
    id: 'b1',
    status: 'reserved',
    stadium: { id: 's1', name: 'Новая арена' },
    field: { id: 'f1', name: 'Поле 1' },
    date: todayInStadiumTz(),
    start: '18:00',
    end: '19:00',
    price: 12000,
    customerName: 'Гость',
    customerPhone: '+77011234567',
    reservedUntil: new Date(Date.now() + 1800000).toISOString(),
    createdAt: new Date().toISOString(),
  },
]);
endpoint(calls, 'PATCH', '/api/admin/bookings/b1/confirm', () => ({}));

async function fill(selector: string, value: string) {
  const input = document.querySelector<HTMLInputElement>(selector)!;
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await flushPromises();
}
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
    await open('/admin/stadiums');
    await shown('m@m.kz');
    button('Одобрить')!.click();
    await shown('Все стадионы проверены');
    expect(patches().map((c) => c.url)).toEqual(['/api/stadiums/s1/approve']);
  });

  it('не отклоняет без причины', async () => {
    await open('/admin/stadiums');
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

  it('на главной ведёт к тому, что ждёт', async () => {
    await open('/admin');
    await shown('Новые заявки');
    expect(
      document.querySelector('a[href="/admin/applications"] .font-mono')
        ?.textContent
    ).toBe('3');
  });

  it('создаёт кабинет из заявки и один раз показывает пароль', async () => {
    await open('/admin/applications');
    await shown('Перезвоните вечером');
    document
      .querySelector<HTMLAnchorElement>('a[href*="application=ap1"]')!
      .click();
    await shown('По заявке: Ержан');
    const name = document.querySelector<HTMLInputElement>('input[name=name]')!;
    expect(name.value).toBe('Арена Туран');

    await fill('input[name=address]', 'ул. 5');
    button('Создать стадион')!.click();
    await shown('Проверьте email менеджера');
    expect(calls.some((c) => c.method === 'POST')).toBe(false);

    await fill('input[name=managerEmail]', 'new@m.kz');
    await fill('input[name=managerUsername]', 'arena');
    button('Создать стадион')!.click();
    await shown('Temp23pass');
    expect(calls.find((c) => c.method === 'POST')!.body).toEqual({
      name: 'Арена Туран',
      address: 'ул. 5',
      district: 'turan',
      phone: '77011234567',
      description: null,
      photoUrl: null,
      newManager: { email: 'new@m.kz', username: 'arena' },
      applicationId: 'ap1',
    });
    button('Готово')!.click();
    await vi.waitFor(() => expect(useRoute().path).toBe('/admin/stadiums/s1'));
    await shown('Расписание');
  });

  it('добавляет менеджера и выдаёт новый пароль', async () => {
    await open('/admin/users');
    await shown('m@m.kz');
    button('Добавить')!.click();
    await vi.waitFor(() =>
      expect(document.querySelector('[role=dialog]')).toBeTruthy()
    );
    await fill('[role=dialog] input[name=email]', 'z@z.kz');
    await fill('[role=dialog] input[name=username]', 'zzz');
    button('Создать менеджера')!.click();
    await shown('Temp23pass');
    button('Готово')!.click();
    await vi.waitFor(() => expect(text()).not.toContain('Temp23pass'));

    document
      .querySelector<HTMLButtonElement>('[aria-label="Изменить: m@m.kz"]')!
      .click();
    await vi.waitFor(() => expect(button('Выдать новый пароль')).toBeTruthy());
    button('Выдать новый пароль')!.click();
    await shown('Reset45pass');
  });

  it('подтверждает бронь любого стадиона', async () => {
    await open('/admin/bookings?status=reserved');
    await vi.waitFor(() => expect(button('Подтвердить')).toBeTruthy());
    expect(text()).toContain('Новая арена');
    button('Подтвердить')!.click();
    await vi.waitFor(() =>
      expect(patches()[0]?.url).toBe('/api/admin/bookings/b1/confirm')
    );
  });
});
