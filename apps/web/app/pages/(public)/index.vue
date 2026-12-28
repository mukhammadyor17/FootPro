<script setup lang="ts">
import {
  DISTRICTS,
  DISTRICT_LABELS,
  type District,
  type StadiumListItem,
} from '@footpro/shared';

definePageMeta({ layout: 'landing' });

const steps = [
  {
    title: 'Выберите час',
    text: 'Свободное время видно сразу, звонить и узнавать не нужно.',
  },
  {
    title: 'Оставьте имя и телефон',
    text: 'Без регистрации и предоплаты. Час сразу закрепляется за вами.',
  },
  {
    title: 'Дождитесь подтверждения',
    text: 'Менеджер стадиона отвечает в течение часа. Статус — по вашей ссылке.',
  },
];

type Tone = 'light' | 'accent' | 'brand';
const TONES: Record<Tone, { card: string; pill: string; text: string }> = {
  light: {
    card: 'bg-white text-stone-900',
    pill: 'bg-cta-100 text-brand-900',
    text: 'text-stone-600',
  },
  accent: {
    card: 'bg-cta-100 text-brand-900',
    pill: 'bg-white text-brand-900',
    text: 'text-brand-900',
  },
  brand: {
    card: 'bg-brand-900 text-white',
    pill: 'bg-cta-100 text-brand-900',
    text: 'text-brand-200',
  },
};
const benefits: { title: string; text: string; icon: string; tone: Tone }[] = [
  {
    title: 'Брони без звонков',
    text: 'Игроки сами выбирают время. Вам остаётся подтвердить бронь в одно нажатие.',
    icon: 'i-lucide-calendar-check',
    tone: 'light',
  },
  {
    title: 'Без двойных броней',
    text: 'Один час нельзя занять дважды, даже если двое нажали одновременно.',
    icon: 'i-lucide-shield-check',
    tone: 'accent',
  },
  {
    title: 'Звонки тоже учтены',
    text: 'Позвонили напрямую — займите час в кабинете, и на сайте он станет занятым.',
    icon: 'i-lucide-phone-call',
    tone: 'brand',
  },
  {
    title: 'Расписание в телефоне',
    text: 'Все поля и брони по дням. Устанавливать ничего не нужно.',
    icon: 'i-lucide-smartphone',
    tone: 'light',
  },
];

const faq = [
  {
    q: 'Нужно ли регистрироваться, чтобы забронировать?',
    a: 'Нет. Достаточно имени и номера телефона.',
  },
  {
    q: 'Как и когда платить?',
    a: 'На месте, напрямую стадиону. Предоплаты на сайте нет.',
  },
  {
    q: 'Что будет, если стадион не ответит?',
    a: 'Бронь ждёт ответа до часа, но не дольше начала игры. Если стадион не подтвердил, она снимается и час снова свободен.',
  },
  {
    q: 'Как отменить бронь?',
    a: 'Позвоните на стадион: номер есть на странице вашей брони.',
  },
  {
    q: 'Как добавить свой стадион?',
    a: 'Оставьте заявку — мы перезвоним и всё настроим. Или создайте кабинет сами.',
  },
];

const route = useRoute();
const router = useRouter();
const api = useApi();

// Фильтр — в query: работает SSR, «назад» и шаринг ссылки.
const district = computed<District | null>(() => {
  const d = route.query.district;
  return DISTRICTS.includes(d as District) ? (d as District) : null;
});
function setDistrict(d: District | null) {
  router.replace({
    query: { ...route.query, district: d ?? undefined },
    hash: route.hash,
  });
}

const {
  data: stadiums,
  status,
  error,
  refresh,
} = await useAsyncData(
  () => `stadiums:${district.value ?? 'all'}`,
  () =>
    api<StadiumListItem[]>('/stadiums', {
      query: { district: district.value ?? undefined },
    }),
  { watch: [district] }
);

// Стадионы без свободных слотов не прячем, но опускаем ниже.
const sorted = computed(() =>
  [...(stadiums.value ?? [])].sort(
    (a, b) => Number(!a.freeToday.length) - Number(!b.freeToday.length)
  )
);
</script>

<template>
  <div>
    <!-- Первый экран -->
    <section
      class="on-dark relative isolate flex min-h-[86svh] items-center pt-14"
    >
      <StadiumBackground class="-z-10" />
      <UContainer class="py-12">
        <div
          class="hero-in mx-auto max-w-xl rounded-2xl border border-white/20 bg-brand-950/50 p-6 text-center text-white shadow-2xl backdrop-blur-md sm:p-9"
        >
          <p class="text-sm font-semibold tracking-wide text-cta-200 uppercase">
            Футбольные поля Шымкента
          </p>
          <h1 class="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Забронируйте поле за минуту
          </h1>
          <p class="mt-4 text-white/85 sm:text-lg">
            Свободные часы видны сразу. Без звонков и регистрации, оплата на
            месте.
          </p>
          <div class="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <a
              href="#stadiums"
              class="tap flex items-center justify-center rounded-md bg-cta-600 px-6 py-3 font-bold text-white shadow-lg transition-colors hover:bg-cta-700"
              >Найти поле</a
            >
            <NuxtLink
              to="/partner"
              class="tap flex items-center justify-center rounded-md border border-white/40 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/10"
              >Подключить стадион</NuxtLink
            >
          </div>
        </div>
      </UContainer>
    </section>

    <UContainer class="space-y-16 py-12 sm:space-y-20 sm:py-16">
      <section id="stadiums" class="scroll-mt-20">
        <SectionTitle
          title="Свободные поля сегодня"
          lead="Выберите район и час — оплата на месте."
        />
        <div
          role="radiogroup"
          aria-label="Район"
          class="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1"
        >
          <UButton
            role="radio"
            :aria-checked="!district"
            :color="!district ? 'secondary' : 'neutral'"
            :variant="!district ? 'solid' : 'outline'"
            class="tap shrink-0"
            @click="setDistrict(null)"
          >
            Все районы
          </UButton>
          <UButton
            v-for="d in DISTRICTS"
            :key="d"
            role="radio"
            :aria-checked="district === d"
            :color="district === d ? 'secondary' : 'neutral'"
            :variant="district === d ? 'solid' : 'outline'"
            class="tap shrink-0"
            @click="setDistrict(d)"
          >
            {{ DISTRICT_LABELS[d] }}
          </UButton>
        </div>

        <div v-if="error" class="mt-6">
          <UAlert
            color="error"
            variant="subtle"
            icon="i-lucide-wifi-off"
            title="Не удалось загрузить стадионы"
            :actions="[
              {
                label: 'Повторить',
                color: 'neutral',
                variant: 'outline',
                onClick: () => refresh(),
              },
            ]"
          />
        </div>

        <div
          v-else-if="status === 'pending' && !stadiums"
          class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <USkeleton v-for="i in 6" :key="i" class="h-96 rounded-lg" />
        </div>

        <UEmpty
          v-else-if="!sorted.length"
          class="mt-10"
          icon="i-lucide-map-pin-off"
          :title="
            district
              ? 'В этом районе пока нет стадионов'
              : 'Стадионов пока нет — скоро появятся'
          "
          :actions="
            district
              ? [
                  {
                    label: 'Показать все районы',
                    color: 'secondary',
                    onClick: () => setDistrict(null),
                  },
                ]
              : []
          "
        />

        <div v-else class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StadiumCard v-for="s in sorted" :key="s.id" :stadium="s" />
        </div>
      </section>

      <section id="how" class="scroll-mt-20 space-y-6">
        <SectionTitle title="Как это работает" />
        <ol class="grid gap-4 md:grid-cols-3">
          <li
            v-for="(step, i) in steps"
            :key="step.title"
            class="rounded-2xl border border-b-4 border-stone-900 bg-white p-5 sm:p-6"
          >
            <span
              class="flex size-10 items-center justify-center rounded-full bg-brand-900 font-mono text-lg font-bold text-white"
              >{{ i + 1 }}</span
            >
            <h3 class="mt-4 text-lg font-bold">{{ step.title }}</h3>
            <p class="mt-1 text-stone-600">{{ step.text }}</p>
          </li>
        </ol>
      </section>

      <section id="partners" class="scroll-mt-20 space-y-6">
        <SectionTitle
          title="Для стадионов"
          lead="Кабинет, который принимает брони вместо телефона."
        />
        <div class="grid gap-4 md:grid-cols-2">
          <article
            v-for="b in benefits"
            :key="b.title"
            class="flex items-center gap-5 rounded-2xl border border-b-4 border-stone-900 p-5 sm:p-7"
            :class="TONES[b.tone].card"
          >
            <div class="min-w-0 flex-1">
              <h3
                class="w-fit rounded-md px-2 py-0.5 text-lg font-bold"
                :class="TONES[b.tone].pill"
              >
                {{ b.title }}
              </h3>
              <p class="mt-3" :class="TONES[b.tone].text">{{ b.text }}</p>
            </div>
            <UIcon
              :name="b.icon"
              class="size-14 shrink-0 text-cta-500 sm:size-20"
            />
          </article>
        </div>
      </section>

      <section id="faq" class="scroll-mt-20 space-y-6">
        <SectionTitle title="Вопросы" />
        <div class="space-y-3">
          <details
            v-for="item in faq"
            :key="item.q"
            class="group rounded-2xl border border-b-4 border-stone-900 bg-white"
          >
            <summary
              class="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 font-semibold sm:px-7 sm:py-5 [&::-webkit-details-marker]:hidden"
            >
              {{ item.q }}
              <UIcon
                name="i-lucide-plus"
                class="size-6 shrink-0 transition-transform group-open:rotate-45"
              />
            </summary>
            <p class="px-5 pb-5 text-stone-600 sm:px-7">{{ item.a }}</p>
          </details>
        </div>
      </section>

      <section
        class="relative overflow-hidden rounded-2xl border border-b-4 border-stone-900 bg-cta-100 p-6 sm:p-10"
      >
        <div class="relative z-10 max-w-md">
          <h2 class="text-2xl font-extrabold text-brand-900 sm:text-3xl">
            У вас есть стадион?
          </h2>
          <p class="mt-3 text-brand-900">
            Оставьте номер — перезвоним, добавим поля и дадим доступ в кабинет.
          </p>
          <UButton to="/partner" size="xl" class="tap mt-6"
            >Оставить заявку</UButton
          >
        </div>
        <BallIcon
          class="pointer-events-none absolute -right-14 -bottom-16 size-56 text-brand-900/15 sm:right-6 sm:size-72 sm:text-brand-900/90"
        />
      </section>
    </UContainer>
  </div>
</template>
