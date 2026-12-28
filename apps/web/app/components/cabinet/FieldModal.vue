<script setup lang="ts">
import {
  SURFACE_LABELS,
  type FieldInput,
  type FieldSurface,
  type ManagerField,
} from '@footpro/shared';
import type { FormError } from '@nuxt/ui';

/** field = null — новое поле. */
const props = withDefaults(
  defineProps<{
    field: ManagerField | null;
    /** Куда создавать; изменить и удалить — `${itemUrl}/:id`. */
    createUrl?: string;
    itemUrl?: string;
  }>(),
  { createUrl: '/fields', itemUrl: '/fields' }
);
const emit = defineEmits<{ saved: [] }>();
const open = defineModel<boolean>('open', { required: true });
const api = useApi();
const toast = useToast();

const state = reactive({
  name: '',
  surface: 'artificial_turf' as FieldSurface,
  capacity: '',
  pricePerHour: '',
});
watch(
  open,
  (isOpen) => {
    if (!isOpen) return;
    state.name = props.field?.name ?? '';
    state.surface = props.field?.surface ?? 'artificial_turf';
    state.capacity = String(props.field?.capacity ?? '');
    state.pricePerHour = String(props.field?.pricePerHour ?? '');
  },
  { immediate: true }
);

const surfaces = Object.entries(SURFACE_LABELS).map(([value, label]) => ({
  value: value as FieldSurface,
  label,
}));

function validate(s: typeof state): FormError[] {
  const errors: FormError[] = [];
  const capacity = Number(s.capacity);
  const price = Number(s.pricePerHour);
  if (!s.name.trim())
    errors.push({ name: 'name', message: 'Введите название' });
  if (!Number.isInteger(capacity) || capacity < 1)
    errors.push({ name: 'capacity', message: 'Целое число от 1' });
  if (!(price > 0))
    errors.push({ name: 'pricePerHour', message: 'Введите цену' });
  return errors;
}

const saving = ref(false);
async function run(request: () => Promise<unknown>, onConflict: string) {
  saving.value = true;
  try {
    await request();
    open.value = false;
    emit('saved');
  } catch (e) {
    toast.add({
      title: errorStatus(e) === 409 ? onConflict : 'Не удалось сохранить',
      description: errorStatus(e) === 409 ? undefined : 'Попробуйте ещё раз.',
      color: 'error',
      icon: 'i-lucide-circle-x',
    });
  } finally {
    saving.value = false;
  }
}

const save = () =>
  run(
    () =>
      api(
        props.field ? `${props.itemUrl}/${props.field.id}` : props.createUrl,
        {
          method: props.field ? 'PATCH' : 'POST',
          body: {
            name: state.name.trim(),
            surface: state.surface,
            capacity: Number(state.capacity),
            pricePerHour: Number(state.pricePerHour),
          } satisfies FieldInput,
        }
      ),
    'Не удалось сохранить'
  );
const remove = () =>
  run(
    () => api(`${props.itemUrl}/${props.field!.id}`, { method: 'DELETE' }),
    'У поля есть брони — его можно только выключить'
  );
</script>

<template>
  <UModal
    v-model:open="open"
    :title="field ? 'Изменить поле' : 'Новое поле'"
    description="Новая цена действует только для новых броней"
  >
    <template #body>
      <UForm
        :state="state"
        :validate="validate"
        class="flex flex-col gap-4"
        @submit="save"
      >
        <UFormField label="Название" name="name" required>
          <UInput
            v-model="state.name"
            size="xl"
            class="w-full"
            placeholder="Например, Поле 1"
          />
        </UFormField>
        <UFormField label="Покрытие" name="surface" required>
          <USelect
            v-model="state.surface"
            :items="surfaces"
            size="xl"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Вместимость, игроков" name="capacity" required>
          <UInput
            v-model="state.capacity"
            inputmode="numeric"
            size="xl"
            class="w-full font-mono"
          />
        </UFormField>
        <UFormField label="Цена за час, ₸" name="pricePerHour" required>
          <UInput
            v-model="state.pricePerHour"
            inputmode="numeric"
            size="xl"
            class="w-full font-mono"
          />
        </UFormField>
        <UButton
          type="submit"
          size="xl"
          block
          :loading="saving"
          class="tap justify-center"
          >Сохранить</UButton
        >
        <UButton
          v-if="field"
          color="error"
          variant="outline"
          icon="i-lucide-trash-2"
          block
          :disabled="saving"
          class="tap justify-center"
          @click="remove"
          >Удалить поле</UButton
        >
      </UForm>
    </template>
  </UModal>
</template>
