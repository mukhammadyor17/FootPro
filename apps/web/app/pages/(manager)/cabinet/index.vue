<script setup lang="ts">
import type { BookingStatus, ManagerBooking } from '@footpro/shared';

definePageMeta({ layout: 'cabinet', middleware: 'manager' });
useSeoMeta({ title: 'Брони', robots: 'noindex' });

const api = useApi();
const route = useRoute();
const router = useRouter();
const toast = useToast();
const today = todayInStadiumTz();

const {
  data: stadium,
  error: stadiumError,
  refresh: refreshStadium,
} = useMyStadium();
const { data: fields } = useMyFields();
const hasActiveField = computed(() => fields.value?.some((f) => f.isActive));

// Дата — в query, как на странице стадиона: «назад» и ссылка работают.
const date = computed({
  get: () => (isIsoDate(route.query.date) ? route.query.date : today),
  set: (v: string) =>
    router.replace({
      query: { ...route.query, date: v === today ? undefined : v },
    }),
});

const {
  data: waiting,
  error: waitingError,
  refresh: refreshWaiting,
} = useAsyncData('cabinet:waiting', () => load({ status: 'reserved' }));
const {
  data: day,
  error: dayError,
  refresh: refreshDay,
} = useAsyncData(
  () => `cabinet:day:${date.value}`,
  () => load({ date: date.value }),
  { watch: [date] }
);

async function load(query: { status?: BookingStatus; date?: string }) {
  try {
    return await api<ManagerBooking[]>('/bookings', { query });
  } catch (e) {
    if (errorStatus(e) === 404) return []; // стадион ещё не создан
    throw e;
  }
}
const refreshAll = () => Promise.all([refreshWaiting(), refreshDay()]);
useIntervalFn(refreshAll, 15000);

const STATUS_ITEMS = [
  { label: 'Все статусы', value: 'all' },
  { label: 'Подтверждённые', value: 'confirmed' },
  { label: 'Ждут ответа', value: 'reserved' },
  { label: 'Отменённые', value: 'cancelled' },
  { label: 'Истекли', value: 'expired' },
];
const status = ref('all');
const dayList = computed(() =>
  (day.value ?? [])
    .filter((b) => status.value === 'all' || b.status === status.value)
    .toSorted((a, b) => a.start.localeCompare(b.start))
);

const busyId = ref<string | null>(null);
async function act(booking: ManagerBooking, action: 'confirm' | 'cancel') {
  busyId.value = booking.id;
  try {
    await api(`/bookings/${booking.id}/${action}`, { method: 'PATCH' });
    toast.add({
      title:
        action === 'confirm'
          ? `${booking.start} — бронь подтверждена`
          : `${booking.start} — слот снова свободен`,
      color: action === 'confirm' ? 'success' : 'neutral',
      icon: action === 'confirm' ? 'i-lucide-check' : 'i-lucide-ban',
    });
  } catch (e) {
    const changed = [400, 404, 409].includes(errorStatus(e) ?? 0);
    toast.add({
      title: changed ? 'Статус брони уже изменился' : 'Не получилось',
      description: changed
        ? 'Срок ответа вышел, или бронь уже обработали. Список обновлён.'
        : 'Проверьте связь и попробуйте ещё раз.',
      color: changed ? 'warning' : 'error',
      icon: changed ? 'i-lucide-timer-off' : 'i-lucide-circle-x',
    });
  } finally {
    await refreshAll();
    busyId.value = null;
  }
}

const manualOpen = ref(false);
async function onCreated(createdDate: string) {
  if (createdDate !== date.value) date.value = createdDate;
  else await refreshAll();
}
</script>

<template>
  <UContainer class="py-6">
    <CabinetLoadError v-if="stadiumError" @retry="refreshStadium()" />

    <UEmpty
      v-else-if="stadium === null"
      class="mt-6"
      icon="i-lucide-building-2"
      title="Добавьте свой стадион"
      description="После проверки он появится в каталоге, и игроки смогут бронировать поля."
      :actions="[{ label: 'Добавить стадион', to: '/cabinet/stadium' }]"
    />

    <template v-else-if="stadium">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-2xl font-extrabold">{{ stadium.name }}</h1>
        <UButton
          v-if="hasActiveField"
          color="secondary"
          icon="i-lucide-phone-call"
          class="tap"
          @click="manualOpen = true"
          >Занять слот</UButton
        >
      </div>
      <CabinetStadiumStatus
        class="mt-4"
        :stadium="stadium"
        @changed="refreshStadium()"
      />
      <UAlert
        v-if="fields && !hasActiveField"
        class="mt-4"
        color="neutral"
        variant="subtle"
        icon="i-lucide-land-plot"
        title="Нет активных полей"
        description="Игроки не смогут забронировать, пока не будет хотя бы одного."
        :actions="[
          {
            label: 'К полям',
            to: '/cabinet/fields',
            color: 'neutral',
            variant: 'outline',
          },
        ]"
      />

      <section class="mt-6" aria-labelledby="waiting-title">
        <h2 id="waiting-title" class="mb-3 text-lg font-bold">
          Ждут ответа
          <span v-if="waiting?.length" class="font-mono text-stone-500">{{
            waiting.length
          }}</span>
        </h2>
        <CabinetLoadError v-if="waitingError" @retry="refreshWaiting()" />
        <div
          v-else-if="waiting?.length"
          class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          <CabinetBookingCard
            v-for="b in waiting"
            :key="b.id"
            :booking="b"
            :busy="busyId === b.id"
            @confirm="act(b, 'confirm')"
            @cancel="act(b, 'cancel')"
            @expired="refreshAll()"
          />
        </div>
        <p v-else-if="waiting" class="text-sm text-stone-600">
          Новых броней нет. Страница обновляется сама.
        </p>
      </section>

      <section class="mt-8" aria-labelledby="day-title">
        <div class="mb-3 flex items-center justify-between gap-3">
          <h2 id="day-title" class="text-lg font-bold">Расписание</h2>
          <USelect
            v-model="status"
            :items="STATUS_ITEMS"
            aria-label="Статус"
            class="tap w-44"
          />
        </div>
        <DateStrip v-model="date" :today="today" :days="14" />
        <CabinetLoadError v-if="dayError" class="mt-4" @retry="refreshDay()" />
        <div
          v-else-if="dayList.length"
          class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          <CabinetBookingCard
            v-for="b in dayList"
            :key="b.id"
            :booking="b"
            :busy="busyId === b.id"
            @confirm="act(b, 'confirm')"
            @cancel="act(b, 'cancel')"
            @expired="refreshAll()"
          />
        </div>
        <p v-else-if="day" class="mt-4 text-sm text-stone-600">
          Броней нет: {{ formatDate(date) }}.
        </p>
      </section>

      <CabinetManualBookingModal
        v-if="fields"
        v-model:open="manualOpen"
        :fields="fields"
        :today="today"
        :initial-date="date < today ? today : date"
        @created="onCreated"
      />
    </template>
  </UContainer>
</template>
