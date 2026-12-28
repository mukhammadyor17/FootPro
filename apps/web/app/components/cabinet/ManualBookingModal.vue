<script setup lang="ts">
import type {
  Availability,
  CreateBookingDto,
  ManagerField,
} from '@footpro/shared';

const props = withDefaults(
  defineProps<{
    fields: ManagerField[];
    today: string;
    initialDate: string;
    /** Адреса API: у менеджера — свои поля, у админа — выбранный стадион. */
    availabilityUrl?: string;
    createUrl?: string;
  }>(),
  {
    availabilityUrl: '/bookings/availability',
    createUrl: '/bookings/manual',
  }
);
const emit = defineEmits<{ created: [date: string] }>();
const open = defineModel<boolean>('open', { required: true });

const api = useApi();
const toast = useToast();

const date = ref(props.initialDate);
const fieldId = ref('');
const slot = ref<string | null>(null);
const conflictStart = ref<string | null>(null);
const contact = ref({ name: '', phone: '' });
const saving = ref(false);

const activeFields = computed(() => props.fields.filter((f) => f.isActive));
const fieldItems = computed(() =>
  activeFields.value.map((f) => ({ label: f.name, value: f.id }))
);

const {
  data: availability,
  error,
  refresh,
} = useAsyncData(
  () => `cabinet:availability:${props.availabilityUrl}:${date.value}`,
  () =>
    api<Availability>(props.availabilityUrl, {
      query: { date: date.value },
    }),
  { immediate: false, watch: [date] }
);
const slots = computed(
  () =>
    availability.value?.fields.find((f) => f.fieldId === fieldId.value)
      ?.slots ?? []
);
const selected = computed(
  () =>
    slots.value.find((s) => s.start === slot.value && s.status === 'free') ??
    null
);
const field = computed(() =>
  activeFields.value.find((f) => f.id === fieldId.value)
);

watch(
  open,
  (isOpen) => {
    if (!isOpen) return;
    date.value = props.initialDate;
    fieldId.value = activeFields.value[0]?.id ?? '';
    contact.value = { name: '', phone: '' };
    slot.value = null;
    conflictStart.value = null;
    refresh();
  },
  { immediate: true }
);
watch([date, fieldId], () => {
  slot.value = null;
  conflictStart.value = null;
});

async function submit(
  customer: Pick<CreateBookingDto, 'customerName' | 'customerPhone'>
) {
  if (!selected.value) return;
  saving.value = true;
  const start = selected.value.start;
  try {
    await api(props.createUrl, {
      method: 'POST',
      body: {
        fieldId: fieldId.value,
        startTime: toStadiumIso(date.value, start),
        ...customer,
      } satisfies CreateBookingDto,
    });
    toast.add({
      title: `${start} занято за «${customer.customerName}»`,
      color: 'success',
      icon: 'i-lucide-check',
    });
    open.value = false;
    emit('created', date.value);
  } catch (e) {
    const status = errorStatus(e) ?? 0;
    if ([400, 404, 409].includes(status)) {
      slot.value = null;
      conflictStart.value = status === 409 ? start : null;
      await refresh();
      toast.add({
        title:
          status === 409
            ? `${start} только что заняли`
            : 'Этот час уже недоступен',
        description: 'Выберите другое время — имя и телефон сохранены.',
        color: 'warning',
        icon: 'i-lucide-timer',
      });
    } else {
      toast.add({
        title: 'Не удалось занять слот',
        description: 'Попробуйте ещё раз.',
        color: 'error',
        icon: 'i-lucide-circle-x',
      });
    }
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="Занять слот"
    description="Для брони по телефону или на месте"
  >
    <template #body>
      <div class="flex flex-col gap-4">
        <DateStrip v-model="date" :today="today" :days="14" />
        <UFormField v-if="activeFields.length > 1" label="Поле">
          <USelect
            v-model="fieldId"
            :items="fieldItems"
            size="xl"
            class="w-full"
          />
        </UFormField>
        <CabinetLoadError v-if="error" @retry="refresh()" />
        <div v-else-if="!availability" class="grid grid-cols-3 gap-2">
          <USkeleton v-for="i in 6" :key="i" class="h-12 rounded-md" />
        </div>
        <SlotGrid
          v-else
          v-model="slot"
          :slots="slots"
          :conflict-start="conflictStart"
        />
        <BookingForm
          v-if="selected && field"
          v-model="contact"
          manual
          :summary="`${formatDate(date)}, ${selected.start}–${selected.end} · ${field.name}`"
          :price="selected.price"
          :loading="saving"
          @submit="submit"
        />
        <p v-else class="text-sm text-stone-600">Выберите свободный час.</p>
      </div>
    </template>
  </UModal>
</template>
