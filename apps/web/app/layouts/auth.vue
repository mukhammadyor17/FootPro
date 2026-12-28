<!-- Вход, регистрация, пароль, заявка: карточка поверх ночного стадиона -->
<template>
  <div class="relative isolate flex min-h-dvh flex-col text-stone-900">
    <div class="fixed inset-0 -z-10">
      <StadiumBackground />
    </div>
    <header class="on-dark">
      <UContainer class="flex h-14 items-center justify-between gap-4">
        <NuxtLink
          to="/"
          aria-label="FootPro — на главную"
          class="tap flex items-center"
        >
          <AppLogo class="h-7 w-auto" />
        </NuxtLink>
        <NuxtLink
          to="/"
          class="tap flex items-center gap-1.5 text-sm text-white/85 hover:text-white"
        >
          <UIcon name="i-lucide-arrow-left" class="size-4" /> К стадионам
        </NuxtLink>
      </UContainer>
    </header>
    <main class="flex flex-1 items-center justify-center px-4 py-8">
      <div
        class="w-full max-w-md rounded-2xl border border-b-4 border-stone-900 bg-white p-5 shadow-2xl sm:p-7"
      >
        <slot />
      </div>
    </main>
  </div>
</template>
