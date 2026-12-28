<script setup lang="ts">
const auth = useAuthStore();
const toast = useToast();

const MANAGER_LINKS = [
  { to: '/cabinet', label: 'Брони', icon: 'i-lucide-calendar-check' },
  { to: '/cabinet/fields', label: 'Поля', icon: 'i-lucide-land-plot' },
  { to: '/cabinet/stadium', label: 'Стадион', icon: 'i-lucide-building-2' },
];
const ADMIN_LINKS = [
  { to: '/admin', label: 'Главная', icon: 'i-lucide-layout-dashboard' },
  { to: '/admin/applications', label: 'Заявки', icon: 'i-lucide-inbox' },
  { to: '/admin/stadiums', label: 'Стадионы', icon: 'i-lucide-building-2' },
  { to: '/admin/bookings', label: 'Брони', icon: 'i-lucide-calendar-check' },
  { to: '/admin/users', label: 'Менеджеры', icon: 'i-lucide-users' },
];
const links = computed(() =>
  auth.user?.role === 'super_admin' ? ADMIN_LINKS : MANAGER_LINKS
);

const route = useRoute();
/** Корень раздела — точное совпадение, остальные — вместе с вложенными. */
const isActive = (to: string) =>
  route.path === to ||
  (to !== '/admin' && to !== '/cabinet' && route.path.startsWith(`${to}/`));

// На телефоне меню прокручивается вбок — активный раздел держим на виду.
const nav = useTemplateRef<HTMLElement>('nav');
function showActive() {
  const el = nav.value;
  const active = el?.querySelector<HTMLElement>('[aria-current="page"]');
  if (!el || !active) return;
  el.scrollLeft = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
}
onMounted(showActive);
watch(() => route.path, showActive, { flush: 'post' });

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
            <AppLogo class="hidden h-7 w-auto sm:block" />
            <AppLogo variant="mark" class="h-7 w-auto sm:hidden" />
          </NuxtLink>
          <div class="flex items-center gap-5">
            <NuxtLink
              to="/password"
              class="tap flex items-center gap-1.5 text-sm text-brand-200 hover:text-white"
            >
              <UIcon name="i-lucide-key-round" class="size-4" />
              Пароль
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
        </div>
        <nav
          ref="nav"
          :aria-label="
            auth.user?.role === 'super_admin' ? 'Админка' : 'Кабинет'
          "
          class="relative -mx-4 flex gap-1 overflow-x-auto px-2 [scrollbar-width:none]"
        >
          <NuxtLink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="tap flex shrink-0 grow items-center justify-center gap-1.5 border-b-2 border-transparent px-3 text-sm font-semibold text-brand-200 hover:text-white sm:grow-0 sm:px-4"
            :class="isActive(link.to) && 'border-white! text-white!'"
            :aria-current="isActive(link.to) ? 'page' : undefined"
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
