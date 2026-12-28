<script setup lang="ts">
import type { AdminSummary } from '@footpro/shared';

definePageMeta({ layout: 'cabinet', middleware: 'admin' });
useSeoMeta({ title: 'Админка', robots: 'noindex' });

const api = useApi();
const { data, error, refresh } = useAsyncData('cabinet:admin-summary', () =>
  api<AdminSummary>('/admin/summary')
);
useIntervalFn(() => refresh(), 60000);

const cards = computed(() => {
  const s = data.value;
  if (!s) return [];
  return [
    {
      label: 'Новые заявки',
      value: s.newApplications,
      to: '/admin/applications',
      urgent: true,
    },
    {
      label: 'Стадионы на проверке',
      value: s.pendingStadiums,
      to: '/admin/stadiums',
      urgent: true,
    },
    {
      label: 'Брони ждут ответа',
      value: s.waitingBookings,
      to: '/admin/bookings?status=reserved',
      urgent: true,
    },
    {
      label: 'Брони на сегодня',
      value: s.todayBookings,
      to: '/admin/bookings',
      urgent: false,
    },
    {
      label: 'Стадионов в каталоге',
      value: s.approvedStadiums,
      to: '/admin/stadiums?status=approved',
      urgent: false,
    },
  ];
});
</script>

<template>
  <UContainer class="py-6">
    <h1 class="text-2xl font-extrabold">Главная</h1>
    <CabinetLoadError v-if="error" class="mt-6" @retry="refresh()" />
    <ul v-else class="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
      <li v-for="card in cards" :key="card.label">
        <NuxtLink
          :to="card.to"
          class="flex h-full flex-col rounded-lg border bg-white p-4 hover:border-brand-600"
          :class="
            card.urgent && card.value
              ? 'border-slot-pending'
              : 'border-stone-200'
          "
        >
          <span class="font-mono text-3xl font-bold">{{ card.value }}</span>
          <span class="mt-1 text-sm text-stone-600">{{ card.label }}</span>
        </NuxtLink>
      </li>
    </ul>
    <div class="mt-6 flex flex-wrap gap-3">
      <UButton to="/admin/stadiums/new" icon="i-lucide-plus" class="tap"
        >Добавить стадион</UButton
      >
      <UButton
        to="/admin/users?new=1"
        color="neutral"
        variant="outline"
        icon="i-lucide-user-plus"
        class="tap"
        >Добавить менеджера</UButton
      >
    </div>
  </UContainer>
</template>
