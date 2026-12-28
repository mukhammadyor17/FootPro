<script setup lang="ts">
import type { FormError } from '@nuxt/ui';

useSeoMeta({ title: 'Вход для стадионов', robots: 'noindex' });

const auth = useAuthStore();
const route = useRoute();
const state = reactive({ email: '', password: '' });
const failed = ref('');
const loading = ref(false);

function validate(s: typeof state): FormError[] {
  const errors: FormError[] = [];
  if (!s.email.trim()) errors.push({ name: 'email', message: 'Введите email' });
  if (!s.password) errors.push({ name: 'password', message: 'Введите пароль' });
  return errors;
}

async function submit() {
  loading.value = true;
  failed.value = '';
  try {
    await auth.login({ email: state.email.trim(), password: state.password });
    if (auth.user)
      await navigateTo(
        auth.user.mustChangePassword
          ? '/password'
          : homeFor(auth.user.role, route.query.next)
      );
  } catch (e) {
    const status = errorStatus(e) ?? 0;
    failed.value =
      status === 403
        ? 'Аккаунт заблокирован администратором FootPro'
        : status === 429
          ? `Слишком много попыток входа. ${retryAfterText(e)}`
          : [400, 401].includes(status)
            ? 'Неверный email или пароль'
            : 'Не удалось войти. Попробуйте ещё раз.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <UContainer class="max-w-md py-8">
    <h1 class="text-2xl font-extrabold">Вход для стадионов</h1>
    <p class="mt-1 text-stone-600">
      Игрокам вход не нужен — бронь без регистрации.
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
      <UFormField label="Email" name="email" required>
        <UInput
          v-model="state.email"
          type="email"
          autocomplete="username"
          size="xl"
          class="w-full"
        />
      </UFormField>
      <UFormField label="Пароль" name="password" required>
        <UInput
          v-model="state.password"
          type="password"
          autocomplete="current-password"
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
        >Войти</UButton
      >
    </UForm>
    <p class="mt-4 text-center text-sm text-stone-600">
      Ещё нет кабинета?
      <NuxtLink to="/register" class="font-semibold text-brand-600 underline"
        >Создать самому</NuxtLink
      >
      или
      <NuxtLink to="/partner" class="font-semibold text-brand-600 underline"
        >оставить заявку</NuxtLink
      >
    </p>
  </UContainer>
</template>
