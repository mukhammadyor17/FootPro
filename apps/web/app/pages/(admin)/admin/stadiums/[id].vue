<script setup lang="ts">
import type {
  AdminBooking,
  AdminStadium,
  ManagerField,
  StadiumInput,
} from '@footpro/shared';

definePageMeta({ layout: 'cabinet', middleware: 'admin' });
useSeoMeta({ title: 'Стадион', robots: 'noindex' });

const api = useApi();
const toast = useToast();
const id = String(useRoute().params.id);
const today = todayInStadiumTz();
const date = ref(today);

const {
  data: stadium,
  error,
  refresh,
} = useAsyncData(`cabinet:admin-stadium:${id}`, () =>
  api<AdminStadium>(`/admin/stadiums/${id}`)
);
const {
  data: fields,
  error: fieldsError,
  refresh: refreshFields,
} = useAsyncData(`cabinet:admin-fields:${id}`, () =>
  api<ManagerField[]>(`/admin/stadiums/${id}/fields`)
);
const {
  data: bookings,
  error: bookingsError,
  refresh: refreshBookings,
} = useAsyncData(
  () => `cabinet:admin-day:${id}:${date.value}`,
  () =>
    api<AdminBooking[]>('/admin/bookings', {
      query: { stadiumId: id, date: date.value },
    }),
  { watch: [date] }
);
const { busyId, act } = useBookingActions('/admin/bookings', () =>
  refreshBookings()
);

async function save(body: StadiumInput) {
  await api(`/admin/stadiums/${id}`, { method: 'PATCH', body });
  toast.add({ title: 'Сохранено', color: 'success', icon: 'i-lucide-check' });
  await refresh();
}

const STATUS = {
  pending: { label: 'На проверке', icon: 'i-lucide-hourglass' },
  approved: { label: 'Опубликован', icon: 'i-lucide-circle-check-big' },
  rejected: { label: 'Отклонён', icon: 'i-lucide-ban' },
} as const;

const changing = ref(false);
async function approve() {
  changing.value = true;
  try {
    await api(`/stadiums/${id}/approve`, { method: 'PATCH' });
  } catch {
    toast.add({
      title: 'Не удалось одобрить',
      description: 'Попробуйте ещё раз.',
      color: 'error',
      icon: 'i-lucide-circle-x',
    });
  } finally {
    await refresh();
    changing.value = false;
  }
}
const rejectOpen = ref(false);
const manualOpen = ref(false);
async function onCreated(createdDate: string) {
  if (createdDate !== date.value) date.value = createdDate;
  else await refreshBookings();
}
</script>

<template>
  <UContainer class="py-6">
    <UButton
      to="/admin/stadiums"
      variant="ghost"
      color="neutral"
      icon="i-lucide-arrow-left"
      class="tap -ml-2"
      >Все стадионы</UButton
    >
    <UEmpty
      v-if="errorStatus(error) === 404"
      class="mt-6"
      icon="i-lucide-map-pin-off"
      title="Стадион не найден"
    />
    <CabinetLoadError v-else-if="error" class="mt-4" @retry="refresh()" />
    <template v-else-if="stadium">
      <div class="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 class="text-2xl font-extrabold">{{ stadium.name }}</h1>
          <p class="mt-1 flex items-center gap-1 text-sm text-stone-600">
            <UIcon :name="STATUS[stadium.status].icon" class="size-4" />
            {{ STATUS[stadium.status].label }} · {{ stadium.manager.email
            }}{{ stadium.manager.isBlocked ? ' (заблокирован)' : '' }}
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <UButton
            v-if="stadium.status !== 'approved'"
            color="success"
            icon="i-lucide-check"
            class="tap"
            :disabled="changing"
            @click="approve"
            >Одобрить</UButton
          >
          <UButton
            v-if="stadium.status !== 'rejected'"
            color="error"
            variant="outline"
            class="tap"
            @click="rejectOpen = true"
            >{{
              stadium.status === 'approved' ? 'Снять с публикации' : 'Отклонить'
            }}</UButton
          >
        </div>
      </div>
      <UAlert
        v-if="stadium.rejectionReason"
        class="mt-4"
        color="neutral"
        variant="subtle"
        icon="i-lucide-message-square-warning"
        title="Причина отклонения"
        :description="stadium.rejectionReason"
      />

      <section class="mt-6" aria-labelledby="day-title">
        <div class="mb-3 flex items-center justify-between gap-3">
          <h2 id="day-title" class="text-lg font-bold">Расписание</h2>
          <UButton
            v-if="fields?.some((f) => f.isActive)"
            color="secondary"
            icon="i-lucide-phone-call"
            class="tap"
            @click="manualOpen = true"
            >Занять слот</UButton
          >
        </div>
        <DateStrip v-model="date" :today="today" :days="14" />
        <CabinetLoadError
          v-if="bookingsError"
          class="mt-4"
          @retry="refreshBookings()"
        />
        <div
          v-else-if="bookings?.length"
          class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          <CabinetBookingCard
            v-for="b in bookings"
            :key="b.id"
            :booking="b"
            :busy="busyId === b.id"
            @confirm="act(b, 'confirm')"
            @cancel="act(b, 'cancel')"
            @expired="refreshBookings()"
          />
        </div>
        <p v-else-if="bookings" class="mt-4 text-sm text-stone-600">
          Броней нет: {{ formatDate(date) }}.
        </p>
      </section>

      <CabinetLoadError
        v-if="fieldsError"
        class="mt-8"
        @retry="refreshFields()"
      />
      <CabinetFieldList
        v-else-if="fields"
        class="mt-8"
        heading="h2"
        :fields="fields"
        :create-url="`/admin/stadiums/${id}/fields`"
        item-url="/admin/fields"
        @changed="refreshFields()"
      />

      <section class="mt-8 max-w-2xl" aria-labelledby="profile-title">
        <h2 id="profile-title" class="mb-3 text-lg font-bold">Профиль</h2>
        <CabinetStadiumForm :stadium="stadium" :save="save" />
      </section>

      <AdminRejectModal
        v-model:open="rejectOpen"
        :stadium="stadium"
        @done="refresh()"
      />
      <CabinetManualBookingModal
        v-if="fields"
        v-model:open="manualOpen"
        :fields="fields"
        :today="today"
        :initial-date="date"
        :availability-url="`/admin/stadiums/${id}/availability`"
        create-url="/admin/bookings"
        @created="onCreated"
      />
    </template>
  </UContainer>
</template>
