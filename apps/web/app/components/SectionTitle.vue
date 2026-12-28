<script setup lang="ts">
defineProps<{ title: string; lead?: string }>();
</script>

<template>
  <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
    <h2
      class="w-fit shrink-0 rounded-md bg-cta-100 px-3 py-1 text-2xl font-extrabold text-brand-900 sm:text-3xl"
    >
      {{ title }}
    </h2>
    <p v-if="lead" class="max-w-md text-stone-600">{{ lead }}</p>
  </div>
</template>
