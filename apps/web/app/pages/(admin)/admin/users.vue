<script setup lang="ts">
import type { AdminUser, StadiumStatus } from '@footpro/shared';

definePageMeta({ layout: 'cabinet', middleware: 'admin' });
useSeoMeta({ title: 'Менеджеры', robots: 'noindex' });

const api = useApi();
const toast = useToast();
const { data, error, refresh } = useAsyncData('cabinet:admin-users', () =>
  api<AdminUser[]>('/admin/users')
);

const STATUS_LABELS: Record<StadiumStatus, string> = {
  pending: 'на проверке',
  approved: 'опубликован',
  rejected: 'отклонён',
};

const search = ref('');
const list = computed(() => {
  const q = search.value.trim().toLowerCase();
  return (data.value ?? []).filter((u) =>
    [u.email, u.username, u.stadium?.name ?? ''].some((v) =>
      v.toLowerCase().includes(q)
    )
  );
});

const route = useRoute();
const editing = ref<AdminUser | null>(null);
const modalOpen = ref(route.query.new === '1');
function edit(user: AdminUser | null) {
  editing.value = user;
  modalOpen.value = true;
}
const issued = ref<{ email: string; password: string } | null>(null);

const busyId = ref<string | null>(null);
async function toggleBlock(user: AdminUser) {
  const block = !user.blockedAt;
  busyId.value = user.id;
  try {
    await api(`/admin/users/${user.id}/${block ? 'block' : 'unblock'}`, {
      method: 'PATCH',
    });
    toast.add({
      title: block
        ? `${user.email} заблокирован`
        : `${user.email} разблокирован`,
      color: 'neutral',
      icon: block ? 'i-lucide-lock' : 'i-lucide-lock-open',
    });
  } catch {
    toast.add({
      title: 'Не получилось',
      description: 'Попробуйте ещё раз.',
      color: 'error',
      icon: 'i-lucide-circle-x',
    });
  } finally {
    await refresh();
    busyId.value = null;
  }
}
</script>

<template>
  <UContainer class="py-6">
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-2xl font-extrabold">Менеджеры</h1>
      <UButton icon="i-lucide-user-plus" class="tap" @click="edit(null)"
        >Добавить</UButton
      >
    </div>
    <p class="mt-1 text-stone-600">
      Заблокированный менеджер не может войти, а его стадион скрыт из каталога.
      Уже созданные брони остаются.
    </p>
    <UInput
      v-model="search"
      type="search"
      icon="i-lucide-search"
      size="xl"
      class="mt-4 w-full sm:max-w-md"
      placeholder="Email, логин или стадион"
      aria-label="Поиск"
    />

    <CabinetLoadError v-if="error" class="mt-6" @retry="refresh()" />
    <p v-else-if="data && !list.length" class="mt-6 text-stone-600">
      {{ data.length ? 'Никого не нашли.' : 'Менеджеров пока нет.' }}
    </p>
    <ul
      v-else-if="data"
      class="mt-6 divide-y divide-stone-200 overflow-hidden rounded-lg border border-stone-200 bg-white"
    >
      <li
        v-for="u in list"
        :key="u.id"
        class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div class="min-w-0">
          <p class="font-semibold break-all">{{ u.email }}</p>
          <p class="text-sm text-stone-600">
            {{ u.username }} ·
            <template v-if="u.stadium">
              <NuxtLink
                :to="`/admin/stadiums/${u.stadium.id}`"
                class="text-brand-600 underline"
                >«{{ u.stadium.name }}»</NuxtLink
              >, {{ STATUS_LABELS[u.stadium.status] }}
            </template>
            <template v-else>без стадиона</template>
          </p>
          <p
            v-if="u.blockedAt"
            class="mt-1 flex items-center gap-1 text-sm font-semibold text-slot-rejected"
          >
            <UIcon name="i-lucide-lock" class="size-4" /> Заблокирован
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-pencil"
            class="tap"
            :aria-label="`Изменить: ${u.email}`"
            @click="edit(u)"
            >Изменить</UButton
          >
          <UButton
            :color="u.blockedAt ? 'neutral' : 'error'"
            variant="outline"
            class="tap shrink-0 justify-center"
            :disabled="busyId === u.id"
            @click="toggleBlock(u)"
            >{{ u.blockedAt ? 'Разблокировать' : 'Заблокировать' }}</UButton
          >
        </div>
      </li>
    </ul>
    <AdminUserModal
      v-model:open="modalOpen"
      :user="editing"
      @saved="refresh()"
      @password="issued = $event"
    />
    <AdminPasswordResult
      :email="issued?.email ?? ''"
      :password="issued?.password ?? null"
      @close="issued = null"
    />
  </UContainer>
</template>
