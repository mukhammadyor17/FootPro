<script setup lang="ts">
import type { PublicBooking } from '#shared/types/api';

useSeoMeta({ title: 'Статус брони', robots: 'noindex' });

const route = useRoute();
const api = useApi();
const id = String(route.params.id);

const {
  data: booking,
  error,
  refresh,
} = await useAsyncData(`booking:${id}`, () =>
  api<PublicBooking>(`/bookings/${id}`)
);
if (error.value && [400, 404].includes(errorStatus(error.value) ?? 0)) {
  throw createError({
    statusCode: 404,
    message: 'Бронь не найдена',
    fatal: true,
  });
}

// Пока ждём менеджера — опрашиваем статус. WebSocket/SSE — отдельная задача.
const { pause, resume } = useIntervalFn(() => refresh(), 15000, {
  immediate: false,
});
watch(
  () => booking.value?.status,
  (s) => (s === 'reserved' ? resume() : pause()),
  { immediate: true }
);
</script>

<template>
  <UContainer class="max-w-2xl py-6">
    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-wifi-off"
      title="Не удалось загрузить бронь"
      :actions="[
        {
          label: 'Повторить',
          color: 'neutral',
          variant: 'outline',
          onClick: () => refresh(),
        },
      ]"
    />
    <template v-else-if="booking">
      <BookingStatusCard :booking="booking" @expired="refresh()" />
      <p class="mt-4 text-center text-sm text-stone-500">
        Сохраните эту страницу — по ссылке всегда виден актуальный статус.
      </p>
    </template>
  </UContainer>
</template>
