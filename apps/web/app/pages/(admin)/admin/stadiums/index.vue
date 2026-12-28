<script setup lang="ts">
import type { AdminStadium, StadiumStatus } from '@footpro/shared';

definePageMeta({ layout: 'cabinet', middleware: 'admin' });
useSeoMeta({ title: 'Стадионы', robots: 'noindex' });

const api = useApi();
const route = useRoute();
const router = useRouter();
const toast = useToast();

const TABS: { value: StadiumStatus; label: string; empty: string }[] = [
  {
    value: 'pending',
    label: 'На проверке',
    empty: 'Все стадионы проверены.',
  },
  {
    value: 'approved',
    label: 'Опубликованы',
    empty: 'Опубликованных стадионов нет.',
  },
  {
    value: 'rejected',
    label: 'Отклонены',
    empty: 'Отклонённых стадионов нет.',
  },
];
const tab = computed(
  () => TABS.find((t) => t.value === route.query.status) ?? TABS[0]!
);
const setTab = (value: StadiumStatus) =>
  router.replace({
    query: { status: value === 'pending' ? undefined : value },
  });

// Все статусы одним ответом: вкладки и счётчики без лишних запросов.
const { data, error, refresh } = useAsyncData('cabinet:admin-stadiums', () =>
  api<AdminStadium[]>('/admin/stadiums')
);
const byStatus = (status: StadiumStatus) =>
  (data.value ?? []).filter((s) => s.status === status);
const list = computed(() => byStatus(tab.value.value));

const busyId = ref<string | null>(null);
async function approve(stadium: AdminStadium) {
  busyId.value = stadium.id;
  try {
    await api(`/stadiums/${stadium.id}/approve`, { method: 'PATCH' });
    toast.add({
      title: stadium.manager.isBlocked
        ? `«${stadium.name}» одобрен, но скрыт: менеджер заблокирован`
        : `«${stadium.name}» опубликован`,
      color: 'success',
      icon: 'i-lucide-check',
    });
  } catch {
    toast.add({
      title: 'Не удалось одобрить',
      description: 'Попробуйте ещё раз.',
      color: 'error',
      icon: 'i-lucide-circle-x',
    });
  } finally {
    await refresh();
    busyId.value = null;
  }
}

const rejecting = ref<AdminStadium | null>(null);
const rejectOpen = ref(false);
function openReject(stadium: AdminStadium) {
  rejecting.value = stadium;
  rejectOpen.value = true;
}
</script>

<template>
  <UContainer class="py-6">
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-2xl font-extrabold">Стадионы</h1>
      <UButton to="/admin/stadiums/new" icon="i-lucide-plus" class="tap"
        >Добавить</UButton
      >
    </div>
    <div
      role="group"
      aria-label="Статус"
      class="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1"
    >
      <UButton
        v-for="t in TABS"
        :key="t.value"
        :color="t.value === tab.value ? 'secondary' : 'neutral'"
        :variant="t.value === tab.value ? 'solid' : 'outline'"
        :aria-pressed="t.value === tab.value"
        class="tap shrink-0"
        @click="setTab(t.value)"
      >
        {{ t.label }}
        <span v-if="data" class="font-mono">{{
          byStatus(t.value).length
        }}</span>
      </UButton>
    </div>

    <CabinetLoadError v-if="error" class="mt-6" @retry="refresh()" />
    <div
      v-else-if="!data"
      class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <USkeleton v-for="i in 3" :key="i" class="h-96 rounded-lg" />
    </div>
    <p v-else-if="!list.length" class="mt-6 text-stone-600">{{ tab.empty }}</p>
    <div v-else class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <AdminStadiumCard
        v-for="s in list"
        :key="s.id"
        :stadium="s"
        :busy="busyId === s.id"
        @approve="approve(s)"
        @reject="openReject(s)"
      />
    </div>
    <AdminRejectModal
      v-model:open="rejectOpen"
      :stadium="rejecting"
      @done="refresh()"
    />
  </UContainer>
</template>
