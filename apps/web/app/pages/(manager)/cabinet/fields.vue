<script setup lang="ts">
definePageMeta({ layout: 'cabinet', middleware: 'manager' });
useSeoMeta({ title: 'Поля', robots: 'noindex' });

const {
  data: stadium,
  error: stadiumError,
  refresh: refreshStadium,
} = useMyStadium();
const { data: fields, error, refresh } = useMyFields();
const reload = () => Promise.all([refresh(), refreshStadium()]);
</script>

<template>
  <UContainer class="py-6">
    <CabinetLoadError v-if="error || stadiumError" @retry="reload()" />
    <UEmpty
      v-else-if="stadium === null"
      class="mt-6"
      icon="i-lucide-building-2"
      title="Сначала добавьте стадион"
      :actions="[{ label: 'Добавить стадион', to: '/cabinet/stadium' }]"
    />
    <CabinetFieldList
      v-else-if="stadium && fields"
      :fields="fields"
      @changed="refresh()"
    />
  </UContainer>
</template>
