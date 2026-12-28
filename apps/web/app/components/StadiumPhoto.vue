<script setup lang="ts">
defineProps<{ src: string | null; alt: string }>();
</script>

<template>
  <!-- 16:9, жёсткая обрезка: менеджеры зальют фото в любых пропорциях -->
  <div class="relative aspect-video overflow-hidden bg-brand-900">
    <NuxtImg
      v-if="src"
      :src="src"
      :alt="alt"
      class="size-full object-cover"
      sizes="100vw sm:50vw lg:33vw"
      loading="lazy"
    />
    <div v-else class="flex size-full items-center justify-center bg-brand-800">
      <BallIcon class="size-14 text-brand-600" />
    </div>
    <slot />
  </div>
</template>
