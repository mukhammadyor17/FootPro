<template>
  <div class="flex min-h-dvh flex-col bg-stone-50 text-stone-900">
    <!-- Брендовый тёмно-зелёный — только оболочка -->
    <header class="on-dark sticky top-0 z-30 bg-brand-900">
      <UContainer class="flex h-14 items-center justify-between gap-4">
        <NuxtLink
          to="/"
          aria-label="FootPro — на главную"
          class="tap flex items-center"
        >
          <AppLogo class="h-7 w-auto" />
        </NuxtLink>
        <NuxtLink
          to="/cabinet"
          class="tap flex items-center text-sm text-brand-200 hover:text-white"
        >
          Кабинет стадиона
        </NuxtLink>
      </UContainer>
    </header>

    <main class="flex-1">
      <slot />
    </main>

    <footer class="on-dark bg-brand-900 py-6 text-sm text-brand-200">
      <UContainer
        class="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
      >
        <span>© {{ year }} FootPro · Шымкент</span>
        <NuxtLink to="/partner" class="tap flex items-center underline"
          >Подключить стадион</NuxtLink
        >
      </UContainer>
    </footer>
  </div>
</template>

<script setup lang="ts">
const year = new Date().getFullYear();
</script>
