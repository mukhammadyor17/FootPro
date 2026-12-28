<script setup lang="ts">
import {
  DISTRICTS,
  DISTRICT_LABELS,
  type District,
  type ManagerStadium,
  type StadiumInput,
} from '@footpro/shared';
import type { FormError } from '@nuxt/ui';

const props = defineProps<{ stadium: ManagerStadium | null }>();
const emit = defineEmits<{ saved: [] }>();
const api = useApi();
const toast = useToast();

const state = reactive({
  name: props.stadium?.name ?? '',
  address: props.stadium?.address ?? '',
  district: (props.stadium?.district ?? 'none') as District | 'none',
  phone: formatPhone(props.stadium?.phone ?? ''),
  description: props.stadium?.description ?? '',
  photoUrl: props.stadium?.photoUrl ?? '',
});
const districts = [
  { label: 'Не указан', value: 'none' as const },
  ...DISTRICTS.map((d) => ({ label: DISTRICT_LABELS[d], value: d })),
];

const willRecheck = computed(
  () =>
    props.stadium?.status === 'approved' &&
    state.name.trim() !== props.stadium.name
);

// Правила те же, что в CreateStadiumDto на бэке.
function validate(s: typeof state): FormError[] {
  const errors: FormError[] = [];
  if (s.name.trim().length < 2)
    errors.push({ name: 'name', message: 'Введите название' });
  if (s.address.trim().length < 2)
    errors.push({ name: 'address', message: 'Введите адрес' });
  const digits = phoneDigits(s.phone);
  if (digits && digits.length !== 10)
    errors.push({ name: 'phone', message: 'Введите номер полностью' });
  if (s.photoUrl.trim() && !/^https:\/\/\S+\.\S+/.test(s.photoUrl.trim()))
    errors.push({
      name: 'photoUrl',
      message: 'Ссылка должна начинаться с https://',
    });
  return errors;
}

const saving = ref(false);
async function save() {
  saving.value = true;
  const recheck = willRecheck.value;
  const digits = phoneDigits(state.phone);
  try {
    await api(props.stadium ? '/stadiums/me' : '/stadiums', {
      method: props.stadium ? 'PATCH' : 'POST',
      body: {
        name: state.name.trim(),
        address: state.address.trim(),
        district: state.district === 'none' ? null : state.district,
        phone: digits ? `7${digits}` : null,
        description: state.description.trim() || null,
        photoUrl: state.photoUrl.trim() || null,
      } satisfies StadiumInput,
    });
    toast.add({
      title: !props.stadium
        ? 'Стадион отправлен на проверку'
        : recheck
          ? 'Сохранено. Новое название на проверке'
          : 'Сохранено',
      color: 'success',
      icon: 'i-lucide-check',
    });
    emit('saved');
  } catch (e) {
    toast.add({
      title: 'Не удалось сохранить',
      description:
        errorStatus(e) === 400
          ? 'Проверьте поля формы.'
          : 'Попробуйте ещё раз.',
      color: 'error',
      icon: 'i-lucide-circle-x',
    });
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <UForm
    :state="state"
    :validate="validate"
    class="flex flex-col gap-4 rounded-lg border border-stone-200 bg-white p-4"
    @submit="save"
  >
    <UFormField label="Название" name="name" required>
      <UInput v-model="state.name" size="xl" class="w-full" />
    </UFormField>
    <UAlert
      v-if="willRecheck"
      color="warning"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      title="Новое название нужно проверить"
      description="После сохранения стадион пропадёт из каталога до одобрения. Уже созданные брони останутся."
      :ui="{ title: 'text-stone-900', description: 'text-stone-700' }"
    />
    <UFormField label="Адрес" name="address" required>
      <UInput v-model="state.address" size="xl" class="w-full" />
    </UFormField>
    <UFormField label="Район" name="district">
      <USelect
        v-model="state.district"
        :items="districts"
        size="xl"
        class="w-full"
      />
    </UFormField>
    <UFormField
      label="Телефон"
      name="phone"
      help="Игроки увидят его на странице стадиона"
    >
      <UInput
        :model-value="state.phone"
        type="tel"
        inputmode="tel"
        size="xl"
        class="w-full font-mono"
        placeholder="+7 (7XX) XXX-XX-XX"
        @update:model-value="state.phone = formatPhoneInput(String($event))"
      />
    </UFormField>
    <UFormField label="Описание" name="description">
      <UTextarea
        v-model="state.description"
        :maxlength="2000"
        :rows="4"
        size="xl"
        class="w-full"
        placeholder="Раздевалки, душ, парковка"
      />
    </UFormField>
    <UFormField label="Ссылка на фото" name="photoUrl">
      <UInput
        v-model="state.photoUrl"
        type="url"
        inputmode="url"
        size="xl"
        class="w-full"
        placeholder="https://"
      />
    </UFormField>
    <UButton
      type="submit"
      size="xl"
      block
      :loading="saving"
      class="tap justify-center"
      >{{ stadium ? 'Сохранить' : 'Отправить на проверку' }}</UButton
    >
  </UForm>
</template>
