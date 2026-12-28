<script setup lang="ts">
import type { FormError, FormSubmitEvent } from '@nuxt/ui';

defineProps<{
  summary: string;
  price: number;
  loading?: boolean;
  /** Бронь создаёт менеджер в кабинете, а не игрок. */
  manual?: boolean;
}>();
const emit = defineEmits<{
  submit: [{ customerName: string; customerPhone: string }];
}>();

// Состояние живёт в компоненте, который не размонтируется при 409 —
// имя и телефон сохраняются, пока пользователь выбирает другой слот.
const state = defineModel<{ name: string; phone: string }>({ required: true });

function validate(s: { name: string; phone: string }): FormError[] {
  const errors: FormError[] = [];
  if (s.name.trim().length < 2)
    errors.push({ name: 'name', message: 'Как к вам обращаться?' });
  if (!isValidKzPhone(s.phone))
    errors.push({ name: 'phone', message: 'Нужен мобильный номер Казахстана' });
  return errors;
}

function onPhoneInput(value: string | number) {
  state.value.phone = formatPhoneInput(String(value));
}

function onSubmit(e: FormSubmitEvent<{ name: string; phone: string }>) {
  emit('submit', {
    customerName: e.data.name.trim(),
    customerPhone: toApiPhone(e.data.phone),
  });
}
</script>

<template>
  <UForm
    :state="state"
    :validate="validate"
    class="flex flex-col gap-4"
    @submit="onSubmit"
  >
    <div class="rounded-md bg-stone-100 px-3 py-2 text-sm">
      <p class="font-semibold">{{ summary }}</p>
      <p class="font-mono text-stone-600">
        {{ formatPrice(price) }} · оплата на месте
      </p>
    </div>

    <UFormField label="Имя" name="name" required>
      <UInput
        v-model="state.name"
        autocomplete="given-name"
        size="xl"
        class="w-full"
        placeholder="Например, Ержан"
      />
    </UFormField>

    <UFormField
      label="Телефон"
      name="phone"
      required
      :hint="manual ? undefined : 'Менеджер позвонит для подтверждения'"
    >
      <UInput
        :model-value="state.phone"
        type="tel"
        inputmode="tel"
        autocomplete="tel"
        size="xl"
        class="w-full font-mono"
        placeholder="+7 (7XX) XXX-XX-XX"
        @update:model-value="onPhoneInput"
      />
    </UFormField>

    <UButton
      type="submit"
      color="primary"
      size="xl"
      block
      :loading="loading"
      class="tap justify-center"
    >
      {{ manual ? 'Занять слот' : 'Забронировать' }}
    </UButton>
    <p class="text-center text-xs text-stone-500">
      {{
        manual
          ? 'Бронь сразу подтверждена, слот станет занятым на сайте.'
          : 'Без регистрации. Бронь держится до часа, пока менеджер её подтверждает.'
      }}
    </p>
  </UForm>
</template>
