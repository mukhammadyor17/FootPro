<script setup lang="ts">
const auth = useAuthStore();
const toast = useToast();

const MANAGER_LINKS = [
  { to: '/cabinet', label: 'Брони', icon: 'i-lucide-calendar-check' },
  { to: '/cabinet/fields', label: 'Поля', icon: 'i-lucide-land-plot' },
  { to: '/cabinet/stadium', label: 'Стадион', icon: 'i-lucide-building-2' },
];
const ADMIN_LINKS = [
  { to: '/admin', label: 'Стадионы', icon: 'i-lucide-building-2' },
  { to: '/admin/users', label: 'Менеджеры', icon: 'i-lucide-users' },
];
const links = computed(() =>
  auth.user?.role === 'super_admin' ? ADMIN_LINKS : MANAGER_LINKS
);

const leaving = ref(false);
async function logout() {
  leaving.value = true;
  try {
    await auth.logout();
    await navigateTo('/login');
  } catch {
    toast.add({
      title: 'Не удалось выйти',
      description: 'Проверьте связь и попробуйте ещё раз.',
      color: 'error',
      icon: 'i-lucide-wifi-off',
    });
  } finally {
    leaving.value = false;
  }
}
</script>

<template>
  <div class="flex min-h-dvh flex-col bg-stone-50 text-stone-900">
    <header class="on-dark sticky top-0 z-30 bg-brand-900">
      <UContainer>
        <div class="flex h-14 items-center justify-between gap-4">
          <NuxtLink
            to="/"
            aria-label="FootPro — на сайт"
            class="tap flex items-center"
          >
            <AppLogo />
          </NuxtLink>
          <button
            type="button"
            class="tap flex cursor-pointer items-center gap-1.5 text-sm text-brand-200 hover:text-white"
            :disabled="leaving"
            @click="logout"
          >
            <UIcon name="i-lucide-log-out" class="size-4" />
            Выйти
          </button>
        </div>
        <nav
          :aria-label="
            auth.user?.role === 'super_admin' ? 'Админка' : 'Кабинет'
          "
          class="-mx-2 flex gap-1"
        >
          <NuxtLink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="tap flex flex-1 items-center justify-center gap-1.5 border-b-2 border-transparent px-2 text-sm font-semibold text-brand-200 hover:text-white sm:flex-none sm:px-4"
            exact-active-class="border-white! text-white!"
          >
            <UIcon :name="link.icon" class="size-4 shrink-0" />
            {{ link.label }}
          </NuxtLink>
        </nav>
      </UContainer>
    </header>
    <main class="flex-1">
      <slot />
    </main>
  </div>
</template>
