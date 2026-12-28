<script setup lang="ts">
import type { BookingStatus, ManagerBooking } from '@footpro/shared';

const props = defineProps<{
  booking: ManagerBooking;
  busy?: boolean;
  /** В админке — чей это стадион. */
  stadiumName?: string;
}>();
defineEmits<{ confirm: []; cancel: []; expired: [] }>();

// Цвет + иконка + подпись: статус не кодируем одним цветом.
const META: Record<
  BookingStatus,
  { icon: string; label: string; color: string }
> = {
  reserved: {
    icon: 'i-lucide-timer',
    label: 'Ждёт',
    color: 'text-slot-pending',
  },
  confirmed: {
    icon: 'i-lucide-circle-check-big',
    label: 'Подтверждена',
    color: 'text-slot-free',
  },
  expired: {
    icon: 'i-lucide-timer-off',
    label: 'Не подтверждена вовремя',
    color: 'text-stone-500',
  },
  cancelled: {
    icon: 'i-lucide-ban',
    label: 'Отменена',
    color: 'text-slot-rejected',
  },
};
const meta = computed(() => META[props.booking.status]);
const closed = computed(
  () =>
    props.booking.status === 'expired' || props.booking.status === 'cancelled'
);
</script>

<template>
  <article
    class="rounded-lg border bg-white p-4"
    :class="[
      booking.status === 'reserved'
        ? 'border-slot-pending'
        : 'border-stone-200',
      closed && 'opacity-70',
    ]"
  >
    <p v-if="stadiumName" class="mb-1 font-semibold">{{ stadiumName }}</p>
    <div class="flex items-start justify-between gap-3">
      <div>
        <p class="font-mono text-lg font-semibold">
          {{ booking.start }}–{{ booking.end }}
        </p>
        <p class="text-sm text-stone-600">
          {{ formatDate(booking.date) }} · {{ booking.field.name }}
        </p>
      </div>
      <p class="flex items-center gap-1 text-right text-sm font-semibold">
        <UIcon :name="meta.icon" class="size-4 shrink-0" :class="meta.color" />
        {{ meta.label }}
      </p>
    </div>

    <div class="mt-3 flex flex-wrap items-center justify-between gap-x-4">
      <p class="font-semibold">{{ booking.customerName }}</p>
      <a
        :href="`tel:${booking.customerPhone}`"
        class="tap flex items-center gap-1 font-mono text-brand-600 underline"
      >
        <UIcon name="i-lucide-phone" class="size-4" />
        {{ formatPhone(booking.customerPhone) }}
      </a>
    </div>
    <p class="font-mono text-sm text-stone-600">
      {{ formatPrice(booking.price) }}
    </p>

    <template v-if="booking.status === 'reserved'">
      <BookingTimer
        class="mt-3"
        label="Осталось на ответ"
        :expires-at="booking.reservedUntil"
        :created-at="booking.createdAt"
        @expired="$emit('expired')"
      />
      <div class="mt-3 grid grid-cols-2 gap-2">
        <UButton
          color="success"
          size="lg"
          icon="i-lucide-check"
          class="tap justify-center"
          :disabled="busy"
          @click="$emit('confirm')"
          >Подтвердить</UButton
        >
        <UButton
          color="neutral"
          variant="outline"
          size="lg"
          class="tap justify-center"
          :disabled="busy"
          @click="$emit('cancel')"
          >Отклонить</UButton
        >
      </div>
    </template>
    <UButton
      v-else-if="booking.status === 'confirmed'"
      color="error"
      variant="outline"
      class="tap mt-3 justify-center"
      :disabled="busy"
      @click="$emit('cancel')"
      >Отменить бронь</UButton
    >
  </article>
</template>
