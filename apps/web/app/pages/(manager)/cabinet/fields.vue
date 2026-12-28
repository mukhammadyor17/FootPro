<script setup lang="ts">
import { SURFACE_LABELS, type ManagerField } from '@footpro/shared';

definePageMeta({ layout: 'cabinet', middleware: 'manager' });
useSeoMeta({ title: 'Поля', robots: 'noindex' });

const api = useApi();
const toast = useToast();
const {
  data: stadium,
  error: stadiumError,
  refresh: refreshStadium,
} = useMyStadium();
const { data: fields, error, refresh } = useMyFields();

const reload = () => Promise.all([refresh(), refreshStadium()]);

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
    await api(`/fields/${field.id}`, { method: 'PATCH', body: { isActive } });
  } catch {
    toast.add({
      title: 'Не удалось изменить поле',
      description: 'Попробуйте ещё раз.',
      color: 'error',
      icon: 'i-lucide-circle-x',
    });
  } finally {
    await refresh();
    switching.value = null;
  }
}
</script>

<template>
  <UContainer class="py-6">
    <CabinetLoadError v-if="error || stadiumError" @retry="reload()" />
    <UEmpty
      v-else-if="stadium === null"
      class="mt-6"
      icon="i-lucide-building-2"
      title="Сначала добавьте стадион"
      :actions="[{ label: 'Добавить стадион', to: '/cabinet/stadium' }]"
    />
    <template v-else-if="stadium && fields">
      <div class="flex items-center justify-between gap-3">
        <h1 class="text-2xl font-extrabold">Поля</h1>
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
              <h2 class="font-bold">{{ f.name }}</h2>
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
        @saved="refresh()"
      />
    </template>
  </UContainer>
</template>
