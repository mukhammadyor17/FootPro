<script setup lang="ts">
import {
  DISTRICTS,
  DISTRICT_LABELS,
  type CreateApplicationRequest,
  type District,
} from '@footpro/shared';
import type { FormError } from '@nuxt/ui';

useSeoMeta({
  title: 'Подключить стадион',
  description:
    'Оставьте номер — перезвоним и настроим кабинет стадиона в FootPro.',
});

const api = useApi();
const state = reactive({
  contactName: '',
  phone: '',
  stadiumName: '',
  district: 'none' as District | 'none',
  comment: '',
});
const districts = [
  { label: 'Не указан', value: 'none' as const },
  ...DISTRICTS.map((d) => ({ label: DISTRICT_LABELS[d], value: d })),
];
const sent = ref(false);
const loading = ref(false);
const failed = ref('');

function validate(s: typeof state): FormError[] {
  const errors: FormError[] = [];
  if (s.contactName.trim().length < 2)
    errors.push({ name: 'contactName', message: 'Как к вам обращаться?' });
  if (phoneDigits(s.phone).length !== 10)
    errors.push({ name: 'phone', message: 'Введите номер полностью' });
  if (s.stadiumName.trim().length < 2)
    errors.push({ name: 'stadiumName', message: 'Введите название' });
  return errors;
}

async function submit() {
  loading.value = true;
  failed.value = '';
  try {
    await api('/applications', {
      method: 'POST',
      body: {
        contactName: state.contactName.trim(),
        phone: toApiPhone(state.phone),
        stadiumName: state.stadiumName.trim(),
        district: state.district === 'none' ? null : state.district,
        comment: state.comment.trim() || null,
      } satisfies CreateApplicationRequest,
    });
    sent.value = true;
  } catch (e) {
    const status = errorStatus(e);
    failed.value =
      status === 429
        ? `Слишком много заявок подряд. ${retryAfterText(e)}`
        : status === 400
          ? 'Проверьте поля формы.'
          : 'Не удалось отправить. Попробуйте ещё раз.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <UContainer class="max-w-md py-8">
    <UEmpty
      v-if="sent"
      icon="i-lucide-circle-check-big"
      title="Заявка отправлена"
      :description="`Перезвоним на ${formatPhoneInput(state.phone)} и всё настроим.`"
      :actions="[{ label: 'К стадионам', to: '/', color: 'secondary' }]"
    />
    <template v-else>
      <h1 class="text-2xl font-extrabold">Подключить стадион</h1>
      <p class="mt-1 text-stone-600">
        Оставьте номер — перезвоним, добавим стадион и поля, дадим доступ в
        кабинет.
      </p>
      <UForm
        :state="state"
        :validate="validate"
        class="mt-6 flex flex-col gap-4 rounded-lg border border-stone-200 bg-white p-4"
        @submit="submit"
      >
        <UAlert
          v-if="failed"
          color="error"
          variant="subtle"
          icon="i-lucide-circle-x"
          :title="failed"
        />
        <UFormField label="Ваше имя" name="contactName" required>
          <UInput
            v-model="state.contactName"
            :maxlength="100"
            autocomplete="name"
            size="xl"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Телефон" name="phone" required>
          <UInput
            :model-value="state.phone"
            type="tel"
            inputmode="tel"
            autocomplete="tel"
            size="xl"
            class="w-full font-mono"
            placeholder="+7 (7XX) XXX-XX-XX"
            @update:model-value="state.phone = formatPhoneInput(String($event))"
          />
        </UFormField>
        <UFormField label="Название стадиона" name="stadiumName" required>
          <UInput
            v-model="state.stadiumName"
            :maxlength="200"
            autocomplete="organization"
            size="xl"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Район" name="district">
          <USelect
            v-model="state.district"
            :items="districts"
            size="xl"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Комментарий" name="comment">
          <UTextarea
            v-model="state.comment"
            :maxlength="1000"
            :rows="3"
            size="xl"
            class="w-full"
            placeholder="Сколько полей, когда удобно позвонить"
          />
        </UFormField>
        <UButton
          type="submit"
          size="xl"
          block
          :loading="loading"
          class="tap justify-center"
          >Отправить заявку</UButton
        >
      </UForm>
      <p class="mt-4 text-center text-sm text-stone-600">
        Хотите сами?
        <NuxtLink to="/register" class="font-semibold text-brand-600 underline"
          >Создайте кабинет</NuxtLink
        >
      </p>
    </template>
  </UContainer>
</template>
