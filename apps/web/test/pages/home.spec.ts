import { mountSuspended } from '@nuxt/test-utils/runtime';
import { expect, it, vi } from 'vitest';
import App from '../../app/app.vue';
import { endpoint, type Call } from '../helpers/api';

const calls: Call[] = [];
endpoint(calls, 'GET', '/api/stadiums', () => [
  {
    id: 's1',
    name: 'Арена Туран',
    address: 'ул. 1',
    district: 'turan',
    description: null,
    phone: null,
    photoUrl: null,
    priceFrom: 12000,
    fieldsCount: 1,
    freeToday: ['18:00'],
    nextFree: null,
  },
]);

it('главная: каталог сразу под первым экраном, заявка и вход доступны', async () => {
  const wrapper = await mountSuspended(App, { route: '/' });
  await vi.waitFor(() => expect(wrapper.text()).toContain('Арена Туран'));

  for (const id of ['stadiums', 'how', 'partners', 'faq']) {
    expect(wrapper.find(`section#${id}`).exists()).toBe(true);
    expect(wrapper.find(`header a[href="#${id}"]`).exists()).toBe(true);
  }
  expect(wrapper.find('a[href="/stadiums/s1?slot=18:00"]').exists()).toBe(true);
  expect(wrapper.findAll('a[href="/partner"]').length).toBeGreaterThan(1);
  expect(wrapper.find('header a[href="/cabinet"]').text()).toBe('Войти');
});
