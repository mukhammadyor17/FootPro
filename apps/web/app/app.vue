<script setup lang="ts">
useSeoMeta({
  titleTemplate: (title) =>
    title
      ? `${title} — FootPro`
      : 'FootPro — бронирование футбольных полей в Шымкенте',
  description:
    'Свободные часы на футбольных полях Шымкента. Бронь без регистрации, оплата на месте.',
});
</script>

<template>
  <UApp :toaster="{ position: 'top-center' }">
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
