<script setup lang="ts">
import { SURFACE_LABELS, type ManagerField } from '@footpro/shared';

const props = withDefaults(
  defineProps<{
    fields: ManagerField[];
    createUrl?: string;
    itemUrl?: string;
    heading?: 'h1' | 'h2';
  }>(),
  { createUrl: '/fields', itemUrl: '/fields', heading: 'h1' }
);
const emit = defineEmits<{ changed: [] }>();
const api = useApi();
const toast = useToast();

const editing = ref<ManagerField | null>(null);
const modalOpen = ref(false);
function edit(field: ManagerField | null) {
  editing.value = field;
  modalOpen.value = true;
}

const switching = ref<string | null>(null);
async function toggle(field: ManagerField, isActive: boolean) {
  switching.value = field.id;
  try {
    await api(`${props.itemUrl}/${field.id}`, {
      method: 'PATCH',
      body: { isActive },
    });
  } catch {
    toast.add({
      title: 'Не удалось изменить поле',
      description: 'Попробуйте ещё раз.',
      color: 'error',
      icon: 'i-lucide-circle-x',
    });
  } finally {
    emit('changed');
    switching.value = null;
  }
}
</script>

<template>
  <section>
    <div class="flex items-center justify-between gap-3">
      <component
        :is="heading"
        :class="
          heading === 'h1' ? 'text-2xl font-extrabold' : 'text-lg font-bold'
        "
        >Поля</component
      >
      <UButton icon="i-lucide-plus" class="tap" @click="edit(null)"
        >Добавить поле</UButton
      >
    </div>
    <p v-if="!fields.length" class="mt-4 text-stone-600">
      Полей пока нет. Добавьте первое, чтобы принимать брони.
    </p>
    <ul v-else class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <li
        v-for="f in fields"
        :key="f.id"
        class="rounded-lg border border-stone-200 bg-white p-4"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-bold">{{ f.name }}</p>
            <p class="text-sm text-stone-600">
              {{ SURFACE_LABELS[f.surface] }} · до {{ f.capacity }} игроков
            </p>
          </div>
          <UButton
            color="neutral"
            variant="ghost"
            icon="i-lucide-pencil"
            :aria-label="`Изменить: ${f.name}`"
            class="tap"
            @click="edit(f)"
          />
        </div>
        <p class="mt-2 font-mono">{{ formatPrice(f.pricePerHour) }} / час</p>
        <USwitch
          class="tap mt-2 items-center"
          :model-value="f.isActive"
          :disabled="switching === f.id"
          :label="f.isActive ? 'Принимает брони' : 'Выключено'"
          @update:model-value="toggle(f, $event)"
        />
      </li>
    </ul>
    <CabinetFieldModal
      v-model:open="modalOpen"
      :field="editing"
      :create-url="createUrl"
      :item-url="itemUrl"
      @saved="$emit('changed')"
    />
  </section>
</template>
