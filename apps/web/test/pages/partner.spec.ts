import { mountSuspended } from '@nuxt/test-utils/runtime';
import { flushPromises } from '@vue/test-utils';
import { expect, it, vi } from 'vitest';
import App from '../../app/app.vue';
import { endpoint, type Call } from '../helpers/api';

const calls: Call[] = [];
endpoint(calls, 'POST', '/api/applications', () => ({}));

it('владелец оставляет заявку', async () => {
  const wrapper = await mountSuspended(App, {
    route: '/partner',
    attachTo: document.body,
  });
  const fill = async (name: string, value: string) => {
    const input = document.querySelector<HTMLInputElement>(
      `input[name=${name}]`
    )!;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await flushPromises();
  };
  const submit = () =>
    document.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
  const shown = (value: string) =>
    vi.waitFor(() => expect(document.body.textContent).toContain(value));

  await fill('contactName', 'Ержан');
  await fill('phone', '8701123');
  await fill('stadiumName', 'Арена Туран');
  submit();
  await shown('Введите номер полностью');
  expect(calls).toHaveLength(0);

  await fill('phone', '87011234567');
  submit();
  await shown('Перезвоним на +7 (701) 123-45-67');
  expect(calls[0]!.body).toEqual({
    contactName: 'Ержан',
    phone: '+77011234567',
    stadiumName: 'Арена Туран',
    district: null,
    comment: null,
  });
  wrapper.unmount();
});
