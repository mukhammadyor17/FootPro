<script setup lang="ts">
import type { BookingStatus, PublicBooking } from '#shared/types/api';

const props = defineProps<{ booking: PublicBooking }>();
defineEmits<{ expired: [] }>();

// Четыре статуса бэка — у каждого свой экран: цвет + иконка + заголовок + что делать дальше.
const META: Record<
  BookingStatus,
  { icon: string; title: string; text: string; tone: string; iconColor: string }
> = {
  reserved: {
    icon: 'i-lucide-hourglass',
    title: 'Ждём подтверждения',
    text: 'Менеджер стадиона подтвердит бронь. Если не успеет — она снимется автоматически и слот освободится.',
    tone: 'border-slot-pending bg-slot-pending-bg',
    iconColor: 'text-slot-pending',
  },
  confirmed: {
    icon: 'i-lucide-circle-check-big',
    title: 'Бронь подтверждена',
    text: 'Поле за вами, оплата на месте. Если планы изменились — позвоните на стадион, чтобы поле досталось другим.',
    tone: 'border-slot-free bg-white',
    iconColor: 'text-slot-free',
  },
  expired: {
    icon: 'i-lucide-timer-off',
    title: 'Время ожидания вышло',
    text: 'Менеджер не успел подтвердить, бронь снята. Слот может быть ещё свободен — проверьте.',
    tone: 'border-stone-300 bg-stone-100',
    iconColor: 'text-stone-500',
  },
  cancelled: {
    icon: 'i-lucide-ban',
    title: 'Бронь отменена стадионом',
    text: 'Попробуйте другое время или позвоните на стадион, если это ошибка.',
    tone: 'border-slot-rejected bg-white',
    iconColor: 'text-slot-rejected',
  },
};

const meta = computed(() => META[props.booking.status]);
const isFinal = computed(
  () =>
    props.booking.status === 'expired' || props.booking.status === 'cancelled'
);
</script>

<template>
  <section
    class="overflow-hidden rounded-lg border-2 text-stone-900"
    :class="meta.tone"
    aria-live="polite"
  >
    <div class="flex gap-3 p-4">
      <UIcon
        :name="meta.icon"
        class="size-8 shrink-0"
        :class="meta.iconColor"
      />
      <div>
        <h1 class="text-xl font-bold">{{ meta.title }}</h1>
        <p class="mt-1 text-sm text-stone-600">{{ meta.text }}</p>
      </div>
    </div>

    <div
      v-if="booking.status === 'reserved'"
      class="border-t border-stone-200 px-4 py-3"
    >
      <BookingTimer
        :expires-at="booking.reservedUntil"
        :created-at="booking.createdAt"
        @expired="$emit('expired')"
      />
    </div>

    <dl
      class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-stone-200 bg-white p-4 text-sm"
    >
      <dt class="text-stone-500">Стадион</dt>
      <dd class="font-semibold">{{ booking.stadium.name }}</dd>
      <dt class="text-stone-500">Адрес</dt>
      <dd>{{ booking.stadium.address }}</dd>
      <dt class="text-stone-500">Поле</dt>
      <dd>{{ booking.field.name }}</dd>
      <dt class="text-stone-500">Когда</dt>
      <dd class="font-mono font-semibold">
        <span class="font-sans capitalize">{{ formatDate(booking.date) }}</span
        >, {{ booking.start }}–{{ booking.end }}
      </dd>
      <dt class="text-stone-500">Цена</dt>
      <dd class="font-mono">{{ formatPrice(booking.price) }}</dd>
      <dt class="text-stone-500">На имя</dt>
      <dd>
        {{ booking.customerName }},
        <span class="font-mono">{{ formatPhone(booking.customerPhone) }}</span>
      </dd>
    </dl>

    <div
      class="flex flex-col gap-2 border-t border-stone-200 bg-white p-4 sm:flex-row"
    >
      <UButton
        v-if="booking.stadium.phone"
        :to="`tel:+${booking.stadium.phone}`"
        color="neutral"
        variant="outline"
        icon="i-lucide-phone"
        size="lg"
        class="tap justify-center"
      >
        Позвонить на стадион
      </UButton>
      <UButton
        v-if="isFinal"
        :to="`/stadiums/${booking.stadium.id}?date=${booking.date}`"
        color="primary"
        size="lg"
        class="tap justify-center"
      >
        Выбрать другое время
      </UButton>
    </div>
  </section>
</template>
