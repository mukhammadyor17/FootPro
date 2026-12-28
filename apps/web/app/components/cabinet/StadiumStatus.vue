<script setup lang="ts">
import type { ManagerStadium } from '@footpro/shared';

const props = defineProps<{ stadium: ManagerStadium }>();
const emit = defineEmits<{ changed: [] }>();
const api = useApi();
const toast = useToast();
const sending = ref(false);

async function resubmit() {
  sending.value = true;
  try {
    await api('/stadiums/me/resubmit', { method: 'POST' });
    toast.add({
      title: 'Стадион отправлен на проверку',
      color: 'success',
      icon: 'i-lucide-check',
    });
  } catch (e) {
    // 409 — статус уже изменился: просто перечитываем.
    if (errorStatus(e) !== 409)
      toast.add({
        title: 'Не удалось отправить',
        description: 'Попробуйте ещё раз.',
        color: 'error',
        icon: 'i-lucide-circle-x',
      });
  } finally {
    sending.value = false;
    emit('changed');
  }
}
</script>

<template>
  <UAlert
    v-if="props.stadium.status === 'pending'"
    color="warning"
    variant="subtle"
    icon="i-lucide-hourglass"
    title="Стадион на проверке"
    description="В каталоге его пока нет. Поля можно добавить уже сейчас."
    :ui="{ title: 'text-stone-900', description: 'text-stone-700' }"
  />
  <UAlert
    v-else-if="props.stadium.status === 'rejected'"
    color="error"
    variant="subtle"
    icon="i-lucide-ban"
    title="Стадион не прошёл проверку"
    :description="
      props.stadium.rejectionReason
        ? `Причина: ${props.stadium.rejectionReason}`
        : 'Проверьте данные стадиона и отправьте его ещё раз.'
    "
    :actions="[
      {
        label: 'Отправить на проверку снова',
        color: 'neutral',
        variant: 'outline',
        loading: sending,
        onClick: resubmit,
      },
    ]"
  />
</template>
