<script setup lang="ts">
import type { AdminBooking, AdminStadium } from '@footpro/shared';

definePageMeta({ layout: 'cabinet', middleware: 'admin' });
useSeoMeta({ title: 'Брони', robots: 'noindex' });

const api = useApi();
const route = useRoute();
const router = useRouter();
const today = todayInStadiumTz();
const ALL = 'all';

const STATUSES: { label: string; value: string }[] = [
  { label: 'Все статусы', value: ALL },
  { label: 'Ждут ответа', value: 'reserved' },
  { label: 'Подтверждённые', value: 'confirmed' },
  { label: 'Отменённые', value: 'cancelled' },
  { label: 'Истекли', value: 'expired' },
];

// Фильтры — в query: ссылкой можно поделиться, «назад» работает.
function queryFilter(name: string) {
  return computed({
    get: () => {
      const value = route.query[name];
      return typeof value === 'string' ? value : ALL;
    },
    set: (value: string) =>
      router.replace({
        query: { ...route.query, [name]: value === ALL ? undefined : value },
      }),
  });
}
const stadiumId = queryFilter('stadium');
const status = queryFilter('status');
/** Ждущие ответа показываем за все дни: срок у них — час, а не дата игры. */
const anyDate = computed(() => status.value === 'reserved');
const date = computed({
  get: () => (isIsoDate(route.query.date) ? route.query.date : today),
  set: (value: string) =>
    router.replace({
      query: { ...route.query, date: value === today ? undefined : value },
    }),
});

const { data: stadiums } = useAsyncData('cabinet:admin-stadiums', () =>
  api<AdminStadium[]>('/admin/stadiums')
);
const stadiumItems = computed(() => [
  { label: 'Все стадионы', value: ALL },
  ...(stadiums.value ?? []).map((s) => ({ label: s.name, value: s.id })),
]);

const query = computed(() => ({
  date: anyDate.value ? undefined : date.value,
  status: status.value === ALL ? undefined : status.value,
  stadiumId: stadiumId.value === ALL ? undefined : stadiumId.value,
}));
const { data, error, refresh } = useAsyncData(
  () => `cabinet:admin-bookings:${JSON.stringify(query.value)}`,
  () => api<AdminBooking[]>('/admin/bookings', { query: query.value }),
  { watch: [query] }
);
useIntervalFn(() => refresh(), 15000);
const { busyId, act } = useBookingActions('/admin/bookings', () => refresh());
</script>

<template>
  <UContainer class="py-6">
    <h1 class="text-2xl font-extrabold">Брони</h1>
    <div class="mt-4 grid gap-3 sm:max-w-xl sm:grid-cols-2">
      <USelect
        v-model="stadiumId"
        :items="stadiumItems"
        aria-label="Стадион"
        size="xl"
      />
      <USelect
        v-model="status"
        :items="STATUSES"
        aria-label="Статус"
        size="xl"
      />
    </div>
    <DateStrip
      v-if="!anyDate"
      v-model="date"
      class="mt-4"
      :today="today"
      :days="14"
    />
    <p v-else class="mt-4 text-sm text-stone-600">
      За все дни, ближайшие к истечению — первыми.
    </p>

    <CabinetLoadError v-if="error" class="mt-6" @retry="refresh()" />
    <div
      v-else-if="data?.length"
      class="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      <CabinetBookingCard
        v-for="b in data"
        :key="b.id"
        :booking="b"
        :stadium-name="b.stadium.name"
        :busy="busyId === b.id"
        @confirm="act(b, 'confirm')"
        @cancel="act(b, 'cancel')"
        @expired="refresh()"
      />
    </div>
    <p v-else-if="data" class="mt-6 text-stone-600">Броней нет.</p>
    <p class="mt-6 text-sm text-stone-600">
      Чтобы занять слот по звонку, откройте нужный стадион.
    </p>
  </UContainer>
</template>
