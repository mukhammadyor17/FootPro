<script setup lang="ts">
import type { FormError } from '@nuxt/ui';

useSeoMeta({ title: 'Разместить стадион' });

const auth = useAuthStore();
const state = reactive({ username: '', email: '', password: '' });
const failed = ref('');
const loading = ref(false);

// Правила те же, что в RegisterDto на бэке.
function validate(s: typeof state): FormError[] {
  const errors: FormError[] = [];
  if (s.username.trim().length < 3)
    errors.push({ name: 'username', message: 'Не короче 3 символов' });
  if (!/^\S+@\S+\.\S+$/.test(s.email.trim()))
    errors.push({ name: 'email', message: 'Проверьте email' });
  if (s.password.length < 8)
    errors.push({ name: 'password', message: 'Не короче 8 символов' });
  return errors;
}

async function submit() {
  loading.value = true;
  failed.value = '';
  try {
    await auth.register({
      username: state.username.trim(),
      email: state.email.trim(),
      password: state.password,
    });
    await navigateTo('/cabinet/stadium');
  } catch (e) {
    const status = errorStatus(e);
    failed.value =
      status === 409
        ? 'Такой email или логин уже занят'
        : status === 429
          ? `Слишком много попыток. ${retryAfterText(e)}`
          : status === 400
            ? 'Проверьте email и пароль'
            : 'Не удалось создать кабинет. Попробуйте ещё раз.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <UContainer class="max-w-md py-8">
    <h1 class="text-2xl font-extrabold">Разместить стадион</h1>
    <p class="mt-1 text-stone-600">
      Создайте кабинет, добавьте стадион и поля. После проверки стадион появится
      в каталоге.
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
      <UFormField label="Логин" name="username" required>
        <UInput
          v-model="state.username"
          autocomplete="nickname"
          size="xl"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Email"
        name="email"
        required
        help="По нему вы будете входить"
      >
        <UInput
          v-model="state.email"
          type="email"
          autocomplete="username"
          size="xl"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Пароль"
        name="password"
        required
        help="Не короче 8 символов"
      >
        <UInput
          v-model="state.password"
          type="password"
          autocomplete="new-password"
          size="xl"
          class="w-full"
        />
      </UFormField>
      <UButton
        type="submit"
        size="xl"
        block
        :loading="loading"
        class="tap justify-center"
        >Создать кабинет</UButton
      >
    </UForm>
    <p class="mt-4 text-center text-sm text-stone-600">
      Не хотите разбираться?
      <NuxtLink to="/partner" class="font-semibold text-brand-600 underline"
        >Оставьте заявку</NuxtLink
      >
      — мы всё настроим.
    </p>
    <p class="mt-2 text-center text-sm text-stone-600">
      Уже есть кабинет?
      <NuxtLink to="/login" class="font-semibold text-brand-600 underline"
        >Войти</NuxtLink
      >
    </p>
  </UContainer>
</template>
