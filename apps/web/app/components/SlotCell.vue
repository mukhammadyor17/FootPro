<script setup lang="ts">
import type { Slot } from '#shared/types/api';

const props = defineProps<{
  item: Slot;
  selected: boolean;
  /** Подсветка слота, который только что увели (409). */
  conflict?: boolean;
  tabindex?: number;
}>();
defineEmits<{ select: [] }>();

type View = 'free' | 'selected' | 'busy' | 'reserved' | 'past';
const view = computed<View>(() =>
  props.selected ? 'selected' : props.item.status
);
const interactive = computed(() => props.item.status === 'free');

// Никогда не кодируем статус только цветом: цвет + иконка + подпись.
const META: Record<View, { icon: string; label: string; cls: string }> = {
  free: {
    icon: 'i-lucide-check',
    label: 'Свободно',
    cls: 'bg-white border-[1.5px] border-slot-free text-stone-900',
  },
  selected: {
    icon: 'i-lucide-circle-dot',
    label: 'Выбрано',
    cls: 'bg-slot-selected border-[1.5px] border-slot-selected text-white',
  },
  busy: {
    icon: 'i-lucide-x',
    label: 'Занято',
    cls: 'bg-stone-100 border-[1.5px] border-transparent text-slot-busy',
  },
  reserved: {
    icon: 'i-lucide-timer',
    label: 'Ждёт',
    cls: 'bg-slot-pending-bg border-[1.5px] border-slot-pending text-stone-700',
  },
  past: {
    icon: 'i-lucide-minus',
    label: 'Прошло',
    cls: 'border-[1.5px] border-dashed border-stone-200 text-stone-400',
  },
};
const meta = computed(() => META[view.value]);
</script>

<template>
  <button
    type="button"
    role="radio"
    :aria-checked="selected"
    :aria-disabled="!interactive"
    :aria-label="`${item.start}–${item.end}, ${meta.label}`"
    :tabindex="tabindex ?? (interactive ? 0 : -1)"
    class="tap flex w-full flex-col items-center justify-center rounded-md px-1 py-1.5 transition-colors"
    :class="[
      meta.cls,
      interactive ? 'cursor-pointer' : 'cursor-not-allowed',
      conflict && 'ring-2 ring-slot-rejected ring-offset-2',
    ]"
    @click="interactive && $emit('select')"
  >
    <span class="font-mono text-sm font-semibold">{{ item.start }}</span>
    <span
      class="flex items-center gap-0.5 text-[11px] leading-tight font-medium"
    >
      <UIcon :name="meta.icon" class="size-3" />
      {{ meta.label }}
    </span>
  </button>
</template>
