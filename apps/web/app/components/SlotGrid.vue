<script setup lang="ts">
import type { Slot } from '#shared/types/api';

const props = defineProps<{ slots: Slot[]; conflictStart?: string | null }>();
const model = defineModel<string | null>({ default: null });

// Roving tabindex: в группу попадаем одним Tab, внутри — стрелками.
const freeStarts = computed(() =>
  props.slots.filter((s) => s.status === 'free').map((s) => s.start)
);
const focusStart = computed(() =>
  model.value && freeStarts.value.includes(model.value)
    ? model.value
    : (freeStarts.value[0] ?? null)
);

const root = ref<HTMLElement | null>(null);
function onKey(e: KeyboardEvent) {
  const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'];
  if (!keys.includes(e.key) || !freeStarts.value.length) return;
  e.preventDefault();
  const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
  const list = freeStarts.value;
  const i = focusStart.value ? list.indexOf(focusStart.value) : -1;
  const next = list[(i + dir + list.length) % list.length]!;
  model.value = next;
  nextTick(() =>
    root.value?.querySelector<HTMLElement>(`[data-start="${next}"]`)?.focus()
  );
}
</script>

<template>
  <div
    ref="root"
    role="radiogroup"
    aria-label="Время"
    class="grid grid-cols-3 gap-2 sm:grid-cols-6"
    @keydown="onKey"
  >
    <SlotCell
      v-for="slot in slots"
      :key="slot.start"
      :data-start="slot.start"
      :item="slot"
      :selected="model === slot.start"
      :conflict="conflictStart === slot.start"
      :tabindex="slot.start === focusStart ? 0 : -1"
      @select="model = slot.start"
    />
  </div>
</template>
