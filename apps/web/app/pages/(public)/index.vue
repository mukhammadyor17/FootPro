<script setup lang="ts">
import {
  DISTRICTS,
  DISTRICT_LABELS,
  type District,
  type StadiumListItem,
} from '@footpro/shared';

useSeoMeta({ title: 'Свободные поля сегодня' });

const route = useRoute();
const router = useRouter();
const api = useApi();

// Фильтр — в query: работает SSR, «назад» и шаринг ссылки.
const district = computed<District | null>(() => {
  const d = route.query.district;
  return DISTRICTS.includes(d as District) ? (d as District) : null;
});
function setDistrict(d: District | null) {
  router.replace({ query: { ...route.query, district: d ?? undefined } });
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
  <UContainer class="py-6 sm:py-8">
    <h1 class="text-2xl font-extrabold sm:text-3xl">Свободные поля сегодня</h1>
    <p class="mt-1 text-stone-600">
      Выберите час и забронируйте без регистрации. Оплата на месте.
    </p>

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
  </UContainer>
</template>
