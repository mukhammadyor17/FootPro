<script setup lang="ts">
import { DISTRICT_LABELS, type StadiumListItem } from '@footpro/shared';

const props = defineProps<{ stadium: StadiumListItem }>();

const MAX_CHIPS = 6;
const chips = computed(() => props.stadium.freeToday.slice(0, MAX_CHIPS));
const more = computed(
  () => props.stadium.freeToday.length - chips.value.length
);
const soldOut = computed(() => props.stadium.freeToday.length === 0);
const to = computed(() => `/stadiums/${props.stadium.id}`);
const location = computed(() =>
  [
    props.stadium.district && DISTRICT_LABELS[props.stadium.district],
    props.stadium.address,
  ]
    .filter(Boolean)
    .join(' · ')
);
</script>

<template>
  <article
    class="flex flex-col overflow-hidden rounded-2xl border border-b-4 border-stone-900 bg-white transition duration-200 hover:-translate-y-1 hover:shadow-xl motion-reduce:transform-none"
  >
    <NuxtLink :to="to" class="block">
      <StadiumPhoto :src="stadium.photoUrl" :alt="stadium.name">
        <!-- Бейдж внутри фото, с тенью: на реальном фото текст должен читаться -->
        <span
          class="absolute top-3 left-3 inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-semibold text-white shadow-md"
          :class="soldOut ? 'bg-stone-800/90' : 'bg-brand-600/95'"
        >
          <UIcon
            :name="soldOut ? 'i-lucide-circle-x' : 'i-lucide-circle-check'"
            class="size-3.5"
          />
          {{
            soldOut
              ? 'На сегодня мест нет'
              : `Свободно сегодня: ${stadium.freeToday.length}`
          }}
        </span>
      </StadiumPhoto>
    </NuxtLink>

    <div class="flex flex-1 flex-col gap-3 p-4">
      <div>
        <NuxtLink :to="to" class="text-lg font-bold hover:underline">{{
          stadium.name
        }}</NuxtLink>
        <p class="mt-0.5 flex items-center gap-1 text-sm text-stone-500">
          <UIcon name="i-lucide-map-pin" class="size-4 shrink-0" />
          {{ location }}
        </p>
      </div>

      <p v-if="stadium.priceFrom !== null" class="text-sm">
        <span class="font-mono font-semibold"
          >от {{ formatPrice(stadium.priceFrom) }}</span
        >
        <span class="text-stone-500">
          / час · полей: {{ stadium.fieldsCount }}</span
        >
      </p>
      <p v-else class="text-sm text-stone-500">Поля скоро появятся</p>

      <!-- Свободные часы прямо в каталоге — это и есть весь продукт -->
      <ul
        v-if="!soldOut"
        class="flex flex-wrap gap-2"
        aria-label="Свободные часы сегодня"
      >
        <li v-for="time in chips" :key="time">
          <NuxtLink
            :to="{ path: to, query: { slot: time } }"
            class="tap inline-flex items-center rounded-sm border-[1.5px] border-slot-free px-3 font-mono text-sm font-semibold text-stone-900"
          >
            {{ time }}
          </NuxtLink>
        </li>
        <li
          v-if="more > 0"
          class="tap inline-flex items-center px-1 text-sm text-stone-500"
        >
          +{{ more }}
        </li>
      </ul>
      <p v-else class="text-sm text-stone-600">
        <template v-if="stadium.nextFree">
          Ближайшее свободное:
          <NuxtLink
            :to="{
              path: to,
              query: {
                date: stadium.nextFree.date,
                slot: stadium.nextFree.start,
              },
            }"
            class="font-semibold text-stone-900 underline"
          >
            {{ formatDate(stadium.nextFree.date) }},
            {{ stadium.nextFree.start }}
          </NuxtLink>
        </template>
        <template v-else>Свободных часов на неделю нет</template>
      </p>

      <UButton
        :to="to"
        color="primary"
        size="lg"
        block
        class="tap mt-auto justify-center"
      >
        Выбрать время
      </UButton>
    </div>
  </article>
</template>
