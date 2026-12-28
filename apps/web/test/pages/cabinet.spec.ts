import type {
  ManagerBooking,
  ManagerField,
  ManagerStadium,
  Slot,
} from '@footpro/shared';
import { mountSuspended } from '@nuxt/test-utils/runtime';
import { flushPromises, type VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../app/app.vue';
import { endpoint, fail, type Call } from '../helpers/api';

const today = todayInStadiumTz();
const calls: Call[] = [];

let loggedIn: boolean;
let stadium: ManagerStadium | null;
let fields: ManagerField[];
let bookings: ManagerBooking[];
let confirmStatus: number;
let slots: Slot[];

const makeBooking = (over: Partial<ManagerBooking> = {}): ManagerBooking => ({
  id: 'b1',
  status: 'reserved',
  field: { id: 'f1', name: 'Поле 1' },
  date: today,
  start: '18:00',
  end: '19:00',
  price: 12000,
  customerName: 'Ержан',
  customerPhone: '+77011234567',
  reservedUntil: new Date(Date.now() + 40 * 60000).toISOString(),
  createdAt: new Date(Date.now() - 20 * 60000).toISOString(),
  ...over,
});

endpoint(calls, 'GET', '/api/auth/me', () =>
  loggedIn
    ? {
        id: 'u1',
        email: 'm@m.kz',
        username: 'mgr',
        role: 'stadium_manager',
        mustChangePassword: temporary,
      }
    : fail(401)
);
endpoint(calls, 'POST', '/api/auth/login', () => {
  if (loginStatus !== 200) return fail(loginStatus);
  loggedIn = true;
  return {};
});
let loginStatus = 200;
let temporary = false;
endpoint(calls, 'POST', '/api/auth/password', () => {
  temporary = false;
  return {};
});
endpoint(calls, 'POST', '/api/auth/logout', () => {
  loggedIn = false;
  return {};
});
endpoint(calls, 'GET', '/api/stadiums/me', () => stadium ?? fail(404));
endpoint(calls, 'PATCH', '/api/stadiums/me', () => stadium);
endpoint(calls, 'POST', '/api/stadiums/me/resubmit', () => {
  stadium = { ...stadium!, status: 'pending' };
  return stadium;
});
endpoint(calls, 'GET', '/api/fields', () => (stadium ? fields : fail(404)));
endpoint(calls, 'PATCH', '/api/fields/f1', () => {
  fields = [{ ...fields[0]!, isActive: false }];
  return fields[0];
});
endpoint(calls, 'DELETE', '/api/fields/f1', () => fail(409));
endpoint(calls, 'GET', '/api/bookings', (event) => {
  if (!stadium) return fail(404);
  const status = new URL(event.path, 'http://x').searchParams.get('status');
  return bookings.filter((b) => !status || b.status === status);
});
endpoint(calls, 'PATCH', '/api/bookings/b1/confirm', () => {
  if (confirmStatus !== 200) {
    bookings = [makeBooking({ status: 'expired' })];
    return fail(confirmStatus);
  }
  bookings = [makeBooking({ status: 'confirmed' })];
  return {};
});
endpoint(calls, 'GET', '/api/bookings/availability', () => ({
  date: today,
  fields: [{ fieldId: 'f1', slots }],
}));
endpoint(calls, 'POST', '/api/bookings/manual', () => ({ id: 'b2' }));

let wrapper: VueWrapper | undefined;
async function open(path: string) {
  wrapper = await mountSuspended(App, { route: path, attachTo: document.body });
  await settle();
}
/** Запросы, переходы и перерисовка. */
async function settle() {
  for (let i = 0; i < 6; i++) {
    await flushPromises();
    await new Promise((r) => setTimeout(r, 15));
  }
}
const text = () => document.body.textContent ?? '';
function button(label: string): HTMLButtonElement {
  const found = [...document.querySelectorAll('button')].find(
    (b) =>
      b.textContent?.trim() === label || b.getAttribute('aria-label') === label
  );
  if (!found) throw new Error(`Нет кнопки «${label}»`);
  return found;
}
async function click(label: string) {
  button(label).click();
  await settle();
}
async function fill(selector: string, value: string) {
  const input = document.querySelector<HTMLInputElement>(selector)!;
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await flushPromises();
}
const sent = (method: string, url: string) =>
  calls.filter((c) => c.method === method && c.url === url);

beforeEach(() => {
  loggedIn = true;
  loginStatus = 200;
  temporary = false;
  confirmStatus = 200;
  stadium = {
    id: 's1',
    name: 'Арена',
    address: 'ул. 1',
    district: 'turan',
    description: null,
    phone: '77011234567',
    photoUrl: null,
    status: 'approved',
    rejectionReason: null,
  };
  fields = [
    {
      id: 'f1',
      name: 'Поле 1',
      surface: 'grass',
      capacity: 10,
      pricePerHour: 12000,
      isActive: true,
    },
  ];
  bookings = [makeBooking()];
  slots = [{ start: '20:00', end: '21:00', status: 'free', price: 12000 }];
  useAuthStore().reset();
  calls.length = 0;
});
afterEach(() => {
  wrapper?.unmount();
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('вход', () => {
  it('без сессии отправляет на вход и возвращает на ту же страницу', async () => {
    loggedIn = false;
    await open('/cabinet/fields');
    expect(useRoute().path).toBe('/login');

    await fill('input[type=email]', 'm@m.kz');
    await fill('input[type=password]', 'secret123');
    await click('Войти');

    expect(sent('POST', '/api/auth/login')[0]!.body).toEqual({
      email: 'm@m.kz',
      password: 'secret123',
    });
    await vi.waitFor(() => expect(useRoute().path).toBe('/cabinet/fields'));
    expect(text()).toContain('Поле 1');
  });

  it.each([
    [401, 'Неверный email или пароль'],
    [403, 'Аккаунт заблокирован администратором FootPro'],
    [429, 'Слишком много попыток входа. Попробуйте позже.'],
  ])('ответ %i при входе: %s', async (status, message) => {
    loggedIn = false;
    loginStatus = status;
    await open('/login');
    await fill('input[type=email]', 'm@m.kz');
    await fill('input[type=password]', 'wrong');
    await click('Войти');
    expect(text()).toContain(message);
  });

  it('с временным паролем сначала просит придумать свой', async () => {
    temporary = true;
    await open('/cabinet');
    await vi.waitFor(() => expect(text()).toContain('Придумайте свой пароль'));
    expect(useRoute().path).toBe('/password');
    await fill('input[name=current]', 'temp-password');
    await fill('input[name=next]', 'my-password');
    await fill('input[name=repeat]', 'my-passwor');
    await click('Сменить пароль');
    expect(text()).toContain('Пароли не совпадают');
    await fill('input[name=repeat]', 'my-password');
    await click('Сменить пароль');
    expect(sent('POST', '/api/auth/password')[0]!.body).toEqual({
      currentPassword: 'temp-password',
      newPassword: 'my-password',
    });
    await vi.waitFor(() => expect(useRoute().path).toBe('/cabinet'));
  });

  it('после входа не уводит на чужой адрес', () => {
    expect(homeFor('stadium_manager', '/cabinet/fields')).toBe(
      '/cabinet/fields'
    );
    for (const next of ['//evil.kz', '/cabinet.evil', '/admin', undefined])
      expect(homeFor('stadium_manager', next)).toBe('/cabinet');
    expect(homeFor('super_admin', '/cabinet')).toBe('/admin');
  });

  it('выход ведёт на страницу входа', async () => {
    await open('/cabinet');
    await click('Выйти');
    expect(useRoute().path).toBe('/login');
    expect(useAuthStore().user).toBeNull();
  });
});

describe('брони', () => {
  it('подтверждает ждущую бронь в одно нажатие', async () => {
    await open('/cabinet');
    expect(text()).toContain('Ержан');
    expect(text()).toContain('+7 (701) 123-45-67');

    await click('Подтвердить');

    expect(sent('PATCH', '/api/bookings/b1/confirm')).toHaveLength(1);
    expect(text()).toContain('Подтверждена');
    expect(text()).toContain('Новых броней нет');
  });

  it('объясняет, если срок ответа уже вышел', async () => {
    confirmStatus = 409;
    await open('/cabinet');
    await click('Подтвердить');
    expect(text()).toContain('Статус брони уже изменился');
    expect(text()).toContain('Не подтверждена вовремя');
  });

  it('менеджер занимает слот по звонку', async () => {
    await open('/cabinet');
    await click('Занять слот');
    document
      .querySelector<HTMLButtonElement>('[role=dialog] [data-start="20:00"]')!
      .click();
    await settle();
    await fill('[role=dialog] input[autocomplete=given-name]', 'Асель');
    await fill('[role=dialog] input[type=tel]', '7017654321');
    document
      .querySelector<HTMLButtonElement>('[role=dialog] button[type=submit]')!
      .click();
    await settle();

    expect(sent('POST', '/api/bookings/manual')[0]!.body).toEqual({
      fieldId: 'f1',
      startTime: `${today}T20:00:00+05:00`,
      customerName: 'Асель',
      customerPhone: '+77017654321',
    });
    expect(document.querySelector('[role=dialog]')).toBeNull();
  });

  it('без стадиона предлагает его добавить', async () => {
    stadium = null;
    await open('/cabinet');
    expect(text()).toContain('Добавьте свой стадион');
  });
});

describe('поля', () => {
  it('выключает поле', async () => {
    await open('/cabinet/fields');
    document.querySelector<HTMLButtonElement>('[role=switch]')!.click();
    await settle();
    expect(sent('PATCH', '/api/fields/f1')[0]!.body).toEqual({
      isActive: false,
    });
    expect(text()).toContain('Выключено');
  });

  it('объясняет, почему поле с бронями не удалить', async () => {
    await open('/cabinet/fields');
    await click('Изменить: Поле 1');
    await click('Удалить поле');
    expect(text()).toContain('У поля есть брони — его можно только выключить');
  });
});

describe('стадион', () => {
  it('предупреждает о проверке только при смене названия', async () => {
    await open('/cabinet/stadium');
    const warning = 'Новое название нужно проверить';
    await fill('input[name=address]', 'ул. 2');
    expect(text()).not.toContain(warning);
    await fill('input[name=name]', 'Новая арена');
    await settle();
    expect(text()).toContain(warning);

    await click('Сохранить');
    expect(sent('PATCH', '/api/stadiums/me')[0]!.body).toEqual({
      name: 'Новая арена',
      address: 'ул. 2',
      district: 'turan',
      phone: '77011234567',
      description: null,
      photoUrl: null,
    });
  });

  it('отклонённый стадион отправляется на проверку снова', async () => {
    stadium!.status = 'rejected';
    stadium!.rejectionReason = 'Уточните адрес';
    await open('/cabinet/stadium');
    expect(text()).toContain('Причина: Уточните адрес');
    await click('Отправить на проверку снова');
    expect(sent('POST', '/api/stadiums/me/resubmit')).toHaveLength(1);
    expect(text()).toContain('Стадион на проверке');
  });
});
