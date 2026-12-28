<script setup lang="ts">
import { PASSWORD_MIN_LENGTH } from '@footpro/shared';
import type { FormError } from '@nuxt/ui';

definePageMeta({ middleware: 'signed-in' });
useSeoMeta({ title: 'Смена пароля', robots: 'noindex' });

const auth = useAuthStore();
const toast = useToast();
const temporary = computed(() => auth.user?.mustChangePassword);
const state = reactive({ current: '', next: '', repeat: '' });
const failed = ref('');
const loading = ref(false);

function validate(s: typeof state): FormError[] {
  const errors: FormError[] = [];
  if (!s.current)
    errors.push({ name: 'current', message: 'Введите текущий пароль' });
  if (s.next.length < PASSWORD_MIN_LENGTH)
    errors.push({
      name: 'next',
      message: `Не короче ${PASSWORD_MIN_LENGTH} символов`,
    });
  if (s.repeat !== s.next)
    errors.push({ name: 'repeat', message: 'Пароли не совпадают' });
  return errors;
}

async function submit() {
  loading.value = true;
  failed.value = '';
  try {
    await auth.changePassword({
      currentPassword: state.current,
      newPassword: state.next,
    });
    toast.add({
      title: 'Пароль изменён',
      color: 'success',
      icon: 'i-lucide-check',
    });
    if (auth.user) await navigateTo(homeFor(auth.user.role));
  } catch (e) {
    const status = errorStatus(e);
    failed.value =
      status === 400
        ? 'Текущий пароль неверный'
        : status === 409
          ? 'Новый пароль должен отличаться от текущего'
          : status === 429
            ? `Слишком много попыток. ${retryAfterText(e)}`
            : 'Не удалось сменить пароль. Попробуйте ещё раз.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <UContainer class="max-w-md py-8">
    <h1 class="text-2xl font-extrabold">
      {{ temporary ? 'Придумайте свой пароль' : 'Смена пароля' }}
    </h1>
    <p class="mt-1 text-stone-600">
      {{
        temporary
          ? 'Вы вошли с временным паролем. Кабинет откроется после смены.'
          : 'На других устройствах придётся войти заново.'
      }}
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
      <UFormField
        :label="temporary ? 'Временный пароль' : 'Текущий пароль'"
        name="current"
        required
      >
        <UInput
          v-model="state.current"
          type="password"
          autocomplete="current-password"
          size="xl"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Новый пароль"
        name="next"
        required
        :help="`Не короче ${PASSWORD_MIN_LENGTH} символов`"
      >
        <UInput
          v-model="state.next"
          type="password"
          autocomplete="new-password"
          size="xl"
          class="w-full"
        />
      </UFormField>
      <UFormField label="Ещё раз" name="repeat" required>
        <UInput
          v-model="state.repeat"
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
        >Сменить пароль</UButton
      >
    </UForm>
  </UContainer>
</template>
