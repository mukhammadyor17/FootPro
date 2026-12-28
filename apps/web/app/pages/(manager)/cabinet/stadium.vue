<script setup lang="ts">
import type { StadiumInput } from '@footpro/shared';

definePageMeta({ layout: 'cabinet', middleware: 'manager' });
useSeoMeta({ title: 'Стадион', robots: 'noindex' });

const api = useApi();
const toast = useToast();
const { data: stadium, error, refresh } = useMyStadium();

async function save(body: StadiumInput) {
  const current = stadium.value;
  const recheck = current?.status === 'approved' && body.name !== current.name;
  await api(current ? '/stadiums/me' : '/stadiums', {
    method: current ? 'PATCH' : 'POST',
    body,
  });
  toast.add({
    title: !current
      ? 'Стадион отправлен на проверку'
      : recheck
        ? 'Сохранено. Новое название на проверке'
        : 'Сохранено',
    color: 'success',
    icon: 'i-lucide-check',
  });
  await refresh();
  if (!current) await navigateTo('/cabinet/fields');
}
</script>

<template>
  <UContainer class="max-w-2xl py-6">
    <CabinetLoadError v-if="error" @retry="refresh()" />
    <template v-else-if="stadium !== undefined">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-2xl font-extrabold">
          {{ stadium ? 'Стадион' : 'Новый стадион' }}
        </h1>
        <UButton
          v-if="stadium?.status === 'approved'"
          :to="`/stadiums/${stadium.id}`"
          color="neutral"
          variant="outline"
          icon="i-lucide-external-link"
          class="tap"
          >На сайте</UButton
        >
      </div>
      <CabinetStadiumStatus
        v-if="stadium"
        class="mb-4"
        :stadium="stadium"
        @changed="refresh()"
      />
      <CabinetStadiumForm
        :key="stadium?.id ?? 'new'"
        :stadium="stadium"
        :save="save"
        :submit-label="stadium ? 'Сохранить' : 'Отправить на проверку'"
        recheck-on-rename
      />
    </template>
  </UContainer>
</template>
