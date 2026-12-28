import type { Availability, StadiumDetails } from '@footpro/shared';
import { mountSuspended } from '@nuxt/test-utils/runtime';
import { flushPromises, type VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../app/app.vue';
import { endpoint, fail, tooMany, type Call } from '../helpers/api';

// Публичная бронь глазами игрока: сетка → форма → экран статуса.
const today = todayInStadiumTz();
const calls: Call[] = [];
let taken: boolean;

endpoint(calls, 'GET', '/api/stadiums/s1', (): StadiumDetails => ({
  id: 's1',
  name: 'Арена',
  address: 'ул. 1',
  district: 'turan',
  description: null,
  phone: '77011234567',
  photoUrl: null,
  fields: [
    {
      id: 'f1',
      name: 'Поле 1',
      surface: 'grass',
      capacity: 10,
      pricePerHour: 12000,
    },
  ],
}));
endpoint(calls, 'GET', '/api/stadiums/s1/availability', (): Availability => ({
  date: today,
  fields: [
    {
      fieldId: 'f1',
      slots: [
        {
          start: '20:00',
          end: '21:00',
          status: taken ? 'reserved' : 'free',
          price: 12000,
        },
        { start: '21:00', end: '22:00', status: 'free', price: 12000 },
      ],
    },
  ],
}));
let conflict = false;
let limited = false;
endpoint(calls, 'POST', '/api/bookings', (event) => {
  if (limited) return tooMany(event, 170);
  taken = true;
  return conflict ? fail(409) : { id: 'b1', status: 'reserved' };
});
endpoint(calls, 'GET', '/api/bookings/b1', () => ({
  id: 'b1',
  status: 'reserved',
  stadium: { id: 's1', name: 'Арена', address: 'ул. 1', phone: '77011234567' },
  field: { id: 'f1', name: 'Поле 1' },
  date: today,
  start: '20:00',
  end: '21:00',
  price: 12000,
  customerName: 'Ержан',
  customerPhone: '+77011234567',
  reservedUntil: new Date(Date.now() + 3600000).toISOString(),
  createdAt: new Date().toISOString(),
}));

const text = () => document.body.textContent ?? '';
const el = <T extends HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
async function fill(selector: string, value: string) {
  const input = el<HTMLInputElement>(selector);
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await flushPromises();
}
async function book() {
  await vi.waitFor(() => expect(el('[data-start="20:00"]')).toBeTruthy());
  el('[data-start="20:00"]').click();
  await vi.waitFor(() => expect(el('input[type=tel]')).toBeTruthy());
  await fill('input[autocomplete=given-name]', 'Ержан');
  await fill('input[type=tel]', '87011234567');
  el('button[type=submit]').click();
}

let wrapper: VueWrapper;
beforeEach(async () => {
  taken = false;
  conflict = false;
  limited = false;
  calls.length = 0;
  clearNuxtData();
  wrapper = await mountSuspended(App, {
    route: '/stadiums/s1',
    attachTo: document.body,
  });
});
afterEach(() => {
  wrapper.unmount();
  document.body.innerHTML = '';
});

describe('бронь игрока', () => {
  it('от выбора часа до экрана статуса', async () => {
    await book();
    await vi.waitFor(() => expect(text()).toContain('Ждём подтверждения'));
    expect(calls.find((c) => c.method === 'POST')!.body).toEqual({
      fieldId: 'f1',
      startTime: `${today}T20:00:00+05:00`,
      customerName: 'Ержан',
      customerPhone: '+77011234567',
    });
    expect(useRoute().path).toBe('/bookings/b1');
  });

  it('слот увели: имя и телефон сохраняются', async () => {
    conflict = true;
    await book();
    await vi.waitFor(() => expect(text()).toContain('20:00 только что заняли'));
    el('[data-start="21:00"]').click();
    await vi.waitFor(() => expect(el('input[type=tel]')).toBeTruthy());
    expect(el<HTMLInputElement>('input[type=tel]').value).toBe(
      '+7 (701) 123-45-67'
    );
  });

  it('лимит броней: говорит, сколько ждать, и не сбрасывает форму', async () => {
    limited = true;
    await book();
    await vi.waitFor(() => expect(text()).toContain('Попробуйте через 3 мин'));
    expect(el<HTMLInputElement>('input[type=tel]').value).toBe(
      '+7 (701) 123-45-67'
    );
  });
});
