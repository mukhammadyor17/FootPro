<script setup lang="ts">
import type {
  AdminUser,
  AdminUserInput,
  TemporaryPassword,
} from '@footpro/shared';
import type { FormError } from '@nuxt/ui';

/** user = null — новый менеджер. */
const props = defineProps<{ user: AdminUser | null }>();
const emit = defineEmits<{
  saved: [];
  password: [value: { email: string; password: string }];
}>();
const open = defineModel<boolean>('open', { required: true });
const api = useApi();

const state = reactive({ email: '', username: '' });
const failed = ref('');
const saving = ref(false);
watch(
  open,
  (isOpen) => {
    if (!isOpen) return;
    state.email = props.user?.email ?? '';
    state.username = props.user?.username ?? '';
    failed.value = '';
  },
  { immediate: true }
);

function validate(s: typeof state): FormError[] {
  const errors: FormError[] = [];
  if (!/^\S+@\S+\.\S+$/.test(s.email.trim()))
    errors.push({ name: 'email', message: 'Проверьте email' });
  if (s.username.trim().length < 3)
    errors.push({ name: 'username', message: 'Не короче 3 символов' });
  return errors;
}

async function run(request: () => Promise<unknown>) {
  saving.value = true;
  failed.value = '';
  try {
    await request();
    open.value = false;
    emit('saved');
  } catch (e) {
    failed.value =
      errorStatus(e) === 409
        ? 'Такой email или логин уже занят'
        : 'Не удалось сохранить. Попробуйте ещё раз.';
  } finally {
    saving.value = false;
  }
}
const submit = () =>
  run(async () => {
    const body: AdminUserInput = {
      email: state.email.trim(),
      username: state.username.trim(),
    };
    if (props.user) {
      await api(`/admin/users/${props.user.id}`, { method: 'PATCH', body });
      return;
    }
    const { temporaryPassword } = await api<TemporaryPassword>('/admin/users', {
      method: 'POST',
      body,
    });
    emit('password', { email: body.email, password: temporaryPassword });
  });
const resetPassword = () =>
  run(async () => {
    const { temporaryPassword } = await api<TemporaryPassword>(
      `/admin/users/${props.user!.id}/password`,
      { method: 'POST' }
    );
    emit('password', { email: props.user!.email, password: temporaryPassword });
  });
</script>

<template>
  <UModal
    v-model:open="open"
    :title="user ? 'Менеджер' : 'Новый менеджер'"
    :description="
      user ? user.email : 'Временный пароль покажем после сохранения'
    "
  >
    <template #body>
      <UForm
        :state="state"
        :validate="validate"
        class="flex flex-col gap-4"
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
            autocomplete="off"
            size="xl"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Логин" name="username" required>
          <UInput
            v-model="state.username"
            autocomplete="off"
            size="xl"
            class="w-full"
          />
        </UFormField>
        <UButton
          type="submit"
          size="xl"
          block
          :loading="saving"
          class="tap justify-center"
          >{{ user ? 'Сохранить' : 'Создать менеджера' }}</UButton
        >
        <template v-if="user">
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-key-round"
            block
            :disabled="saving"
            class="tap justify-center"
            @click="resetPassword"
            >Выдать новый пароль</UButton
          >
          <p class="text-center text-xs text-stone-500">
            Старый пароль и все открытые сессии перестанут работать.
          </p>
        </template>
      </UForm>
    </template>
  </UModal>
</template>
