<script setup lang="ts">
const props = withDefaults(
  defineProps<{ expiresAt: string; createdAt: string; label?: string }>(),
  { label: 'Менеджер ответит в течение' }
);
const emit = defineEmits<{ expired: [] }>();

// Абсолютная разница двух моментов — это не конвертация пояса.
const now = useNow({ scheduler: (cb) => useIntervalFn(cb, 1000) });
const total = computed(() =>
  Math.max(1, Date.parse(props.expiresAt) - Date.parse(props.createdAt))
);
const left = computed(() =>
  Math.max(0, Date.parse(props.expiresAt) - now.value.getTime())
);
const minutes = computed(() => left.value / 60000);

watch(
  () => left.value === 0,
  (done) => done && emit('expired'),
  { immediate: true }
);

const mmss = computed(() => {
  const s = Math.ceil(left.value / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
});

// Три уровня срочности: > 30 мин, 10–30, < 10.
const level = computed(() =>
  minutes.value > 30 ? 'calm' : minutes.value > 10 ? 'warn' : 'hot'
);
const styles = {
  calm: { text: 'text-stone-500 text-2xl', bar: 'bg-stone-300' },
  warn: { text: 'text-slot-pending text-2xl', bar: 'bg-slot-pending' },
  hot: {
    text: 'text-slot-rejected text-4xl font-bold',
    bar: 'bg-slot-rejected',
  },
} as const;
</script>

<template>
  <div role="timer" :aria-label="`Осталось ${mmss}`">
    <div class="flex items-baseline justify-between gap-2">
      <span class="text-sm text-stone-600">{{ label }}</span>
      <span
        class="font-mono font-semibold tabular-nums"
        :class="styles[level].text"
        >{{ mmss }}</span
      >
    </div>
    <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100">
      <div
        class="h-full rounded-full transition-[width] duration-1000 ease-linear"
        :class="styles[level].bar"
        :style="{ width: `${(left / total) * 100}%` }"
      />
    </div>
  </div>
</template>
