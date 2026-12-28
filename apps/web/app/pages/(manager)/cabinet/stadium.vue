<script setup lang="ts">
definePageMeta({ layout: 'cabinet', middleware: 'manager' });
useSeoMeta({ title: 'Стадион', robots: 'noindex' });

const { data: stadium, error, refresh } = useMyStadium();

async function onSaved() {
  const created = !stadium.value;
  await refresh();
  if (created) await navigateTo('/cabinet/fields');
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
        @saved="onSaved"
      />
    </template>
  </UContainer>
</template>
