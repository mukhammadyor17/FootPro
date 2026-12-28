<script setup lang="ts">
import {
  DISTRICT_LABELS,
  type AdminApplication,
  type ApplicationStatus,
} from '@footpro/shared';

definePageMeta({ layout: 'cabinet', middleware: 'admin' });
useSeoMeta({ title: 'Заявки', robots: 'noindex' });

const api = useApi();
const toast = useToast();
const { data, error, refresh } = useAsyncData(
  'cabinet:admin-applications',
  () => api<AdminApplication[]>('/admin/applications')
);
const fresh = computed(() => data.value?.filter((a) => a.status === 'new'));
const processed = computed(() => data.value?.filter((a) => a.status !== 'new'));

const LABELS: Record<ApplicationStatus, string> = {
  new: 'Новая',
  approved: 'Кабинет создан',
  rejected: 'Отклонена',
};
const receivedAt = (iso: string) =>
  new Intl.DateTimeFormat('ru-KZ', {
    timeZone: STADIUM_TZ,
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));

const busyId = ref<string | null>(null);
async function reject(application: AdminApplication) {
  busyId.value = application.id;
  try {
    await api(`/admin/applications/${application.id}/reject`, {
      method: 'PATCH',
    });
  } catch (e) {
    toast.add({
      title:
        errorStatus(e) === 409
          ? 'Заявку уже обработали'
          : 'Не удалось отклонить',
      color: 'warning',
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
    <h1 class="text-2xl font-extrabold">Заявки</h1>
    <p class="mt-1 text-stone-600">
      Владельцы оставляют их на странице «Подключить стадион». Позвоните и
      создайте кабинет.
    </p>
    <CabinetLoadError v-if="error" class="mt-6" @retry="refresh()" />
    <template v-else-if="fresh && processed">
      <p v-if="!fresh.length" class="mt-6 text-stone-600">Новых заявок нет.</p>
      <div v-else class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="a in fresh"
          :key="a.id"
          class="flex flex-col gap-2 rounded-lg border border-slot-pending bg-white p-4"
        >
          <div>
            <h2 class="text-lg font-bold break-words">{{ a.stadiumName }}</h2>
            <p class="text-sm text-stone-600">
              {{ a.district ? DISTRICT_LABELS[a.district] : 'Район не указан' }}
              · {{ receivedAt(a.createdAt) }}
            </p>
          </div>
          <p class="font-semibold">{{ a.contactName }}</p>
          <a
            :href="`tel:${a.phone}`"
            class="tap flex items-center gap-1 font-mono text-brand-600 underline"
          >
            <UIcon name="i-lucide-phone" class="size-4" />
            {{ formatPhone(a.phone) }}
          </a>
          <p v-if="a.comment" class="text-sm break-words text-stone-700">
            {{ a.comment }}
          </p>
          <div class="mt-auto flex flex-wrap gap-2 pt-1">
            <UButton
              :to="`/admin/stadiums/new?application=${a.id}`"
              size="lg"
              class="tap flex-1 justify-center"
              >Создать кабинет</UButton
            >
            <UButton
              color="neutral"
              variant="outline"
              size="lg"
              class="tap justify-center"
              :disabled="busyId === a.id"
              @click="reject(a)"
              >Отклонить</UButton
            >
          </div>
        </article>
      </div>
      <section v-if="processed.length" class="mt-8">
        <h2 class="text-lg font-bold">Обработанные</h2>
        <ul
          class="mt-3 divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white"
        >
          <li
            v-for="a in processed"
            :key="a.id"
            class="flex flex-wrap justify-between gap-x-4 gap-y-1 p-3 text-sm"
          >
            <span>
              <b>{{ a.stadiumName }}</b> · {{ a.contactName }},
              <a :href="`tel:${a.phone}`" class="font-mono underline">{{
                formatPhone(a.phone)
              }}</a>
            </span>
            <span class="text-stone-600">{{ LABELS[a.status] }}</span>
          </li>
        </ul>
      </section>
    </template>
  </UContainer>
</template>
