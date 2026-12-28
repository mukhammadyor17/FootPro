<script setup lang="ts">
import {
  REJECTION_REASON_MAX,
  REJECTION_REASON_MIN,
  type AdminStadium,
  type RejectStadiumRequest,
} from '@footpro/shared';
import type { FormError } from '@nuxt/ui';

const props = defineProps<{ stadium: AdminStadium | null }>();
const emit = defineEmits<{ done: [] }>();
const open = defineModel<boolean>('open', { required: true });
const api = useApi();
const toast = useToast();

const state = reactive({ reason: '' });
const saving = ref(false);
const published = computed(() => props.stadium?.status === 'approved');
watch(open, (isOpen) => {
  if (isOpen) state.reason = '';
});

function validate(s: typeof state): FormError[] {
  return s.reason.trim().length < REJECTION_REASON_MIN
    ? [{ name: 'reason', message: 'Напишите, что нужно исправить' }]
    : [];
}

async function submit() {
  if (!props.stadium) return;
  saving.value = true;
  try {
    await api(`/stadiums/${props.stadium.id}/reject`, {
      method: 'PATCH',
      body: { reason: state.reason.trim() } satisfies RejectStadiumRequest,
    });
    open.value = false;
    emit('done');
  } catch {
    toast.add({
      title: 'Не удалось отклонить',
      description: 'Попробуйте ещё раз. Текст причины сохранён.',
      color: 'error',
      icon: 'i-lucide-circle-x',
    });
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="published ? 'Снять с публикации' : 'Отклонить стадион'"
    :description="stadium?.name"
  >
    <template #body>
      <UForm
        :state="state"
        :validate="validate"
        class="flex flex-col gap-4"
        @submit="submit"
      >
        <UFormField
          label="Причина"
          name="reason"
          required
          help="Менеджер увидит этот текст в кабинете"
        >
          <UTextarea
            v-model="state.reason"
            :maxlength="REJECTION_REASON_MAX"
            :rows="4"
            autofocus
            size="xl"
            class="w-full"
            placeholder="Например: по этому адресу нет футбольного поля"
          />
        </UFormField>
        <UButton
          type="submit"
          color="error"
          size="xl"
          block
          :loading="saving"
          class="tap justify-center"
          >{{ published ? 'Снять с публикации' : 'Отклонить' }}</UButton
        >
      </UForm>
    </template>
  </UModal>
</template>
