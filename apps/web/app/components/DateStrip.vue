<script setup lang="ts">
const props = withDefaults(defineProps<{ today: string; days?: number }>(), {
  days: 7,
});
const model = defineModel<string>({ required: true });

const dates = computed(() =>
  Array.from({ length: props.days }, (_, i) => {
    const date = addDays(props.today, i);
    const label =
      i === 0
        ? 'Сегодня'
        : i === 1
          ? 'Завтра'
          : formatDate(date, { day: undefined, month: undefined });
    return { date, label, day: formatDate(date, { weekday: undefined }) };
  })
);
</script>

<template>
  <div
    role="radiogroup"
    aria-label="Дата"
    class="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
  >
    <button
      v-for="d in dates"
      :key="d.date"
      type="button"
      role="radio"
      :aria-checked="model === d.date"
      class="tap flex min-w-20 shrink-0 flex-col items-center justify-center rounded-md border px-3 py-1.5 text-sm transition-colors"
      :class="
        model === d.date
          ? 'border-brand-900 bg-brand-900 text-white'
          : 'border-stone-200 bg-white text-stone-700'
      "
      @click="model = d.date"
    >
      <span class="font-semibold capitalize">{{ d.label }}</span>
      <span
        class="text-xs"
        :class="model === d.date ? 'text-brand-200' : 'text-stone-500'"
        >{{ d.day }}</span
      >
    </button>
  </div>
</template>
