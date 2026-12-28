<script setup lang="ts">
// Шапка прилипает к верху и просвечивает поверх первого экрана.
const year = new Date().getFullYear();
const links = [
  { label: 'Стадионы', to: '#stadiums' },
  { label: 'Как это работает', to: '#how' },
  { label: 'Для стадионов', to: '#partners' },
  { label: 'Вопросы', to: '#faq' },
];
</script>

<template>
  <div class="flex min-h-dvh flex-col bg-stone-50 text-stone-900">
    <header
      class="on-dark fixed inset-x-0 top-0 z-30 border-b border-white/10 bg-brand-900/90 backdrop-blur-md"
    >
      <UContainer class="flex h-14 items-center justify-between gap-4">
        <NuxtLink
          to="/"
          aria-label="FootPro — на главную"
          class="tap flex items-center"
        >
          <AppLogo class="h-7 w-auto" />
        </NuxtLink>
        <nav class="flex items-center gap-5" aria-label="Разделы">
          <a
            v-for="link in links"
            :key="link.to"
            :href="link.to"
            class="hidden text-sm text-white/80 hover:text-white md:inline"
            >{{ link.label }}</a
          >
          <NuxtLink
            to="/cabinet"
            class="rounded-md bg-white px-3 py-1.5 text-sm font-semibold text-brand-900 transition-colors hover:bg-cta-100"
            >Войти</NuxtLink
          >
        </nav>
      </UContainer>
    </header>

    <main class="flex-1">
      <slot />
    </main>

    <footer class="on-dark bg-brand-900 py-6 text-sm text-brand-200">
      <UContainer
        class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
      >
        <span>© {{ year }} FootPro · Шымкент</span>
        <span class="flex gap-5">
          <NuxtLink to="/partner" class="tap flex items-center hover:text-white"
            >Подключить стадион</NuxtLink
          >
          <NuxtLink to="/cabinet" class="tap flex items-center hover:text-white"
            >Войти</NuxtLink
          >
        </span>
      </UContainer>
    </footer>
  </div>
</template>
