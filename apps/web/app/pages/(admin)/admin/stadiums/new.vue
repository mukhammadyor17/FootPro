<script setup lang="ts">
import type {
  AdminApplication,
  AdminCreateStadiumRequest,
  AdminCreateStadiumResponse,
  AdminUser,
  StadiumInput,
} from '@footpro/shared';

definePageMeta({ layout: 'cabinet', middleware: 'admin' });
useSeoMeta({ title: 'Новый стадион', robots: 'noindex' });

const api = useApi();
const route = useRoute();
const applicationId = computed(() =>
  typeof route.query.application === 'string' ? route.query.application : null
);

const { data, error, refresh } = useAsyncData(
  () => `cabinet:admin-new-stadium:${applicationId.value ?? ''}`,
  async () => {
    const [users, applications] = await Promise.all([
      api<AdminUser[]>('/admin/users'),
      applicationId.value
        ? api<AdminApplication[]>('/admin/applications')
        : Promise.resolve([]),
    ]);
    return {
      freeManagers: users.filter((u) => !u.stadium && !u.blockedAt),
      application:
        applications.find(
          (a) => a.id === applicationId.value && a.status === 'new'
        ) ?? null,
    };
  }
);
const prefill = computed(() => {
  const a = data.value?.application;
  return a
    ? { name: a.stadiumName, district: a.district, phone: a.phone }
    : null;
});

const NEW_MANAGER = 'new';
const managerId = ref(NEW_MANAGER);
const manager = reactive({ email: '', username: '' });
const managerItems = computed(() => [
  { label: 'Создать нового', value: NEW_MANAGER },
  ...(data.value?.freeManagers ?? []).map((u) => ({
    label: `${u.email} (${u.username})`,
    value: u.id,
  })),
]);
const managerError = ref('');

const created = ref<AdminCreateStadiumResponse | null>(null);
async function save(body: StadiumInput) {
  const isNew = managerId.value === NEW_MANAGER;
  created.value = await api<AdminCreateStadiumResponse>('/admin/stadiums', {
    method: 'POST',
    body: {
      ...body,
      ...(isNew
        ? {
            newManager: {
              email: manager.email.trim(),
              username: manager.username.trim(),
            },
          }
        : { managerId: managerId.value }),
      applicationId: data.value?.application?.id,
    } satisfies AdminCreateStadiumRequest,
  });
  if (!created.value.temporaryPassword) await openStadium();
}
const openStadium = () => navigateTo(`/admin/stadiums/${created.value!.id}`);

/** Форма стадиона проверяет свои поля сама, менеджера — здесь. */
async function checkAndSave(body: StadiumInput) {
  managerError.value = '';
  if (managerId.value === NEW_MANAGER) {
    if (!/^\S+@\S+\.\S+$/.test(manager.email.trim()))
      managerError.value = 'Проверьте email менеджера';
    else if (manager.username.trim().length < 3)
      managerError.value = 'Логин менеджера — не короче 3 символов';
  }
  if (managerError.value) throw new Error(managerError.value);
  await save(body);
}
const errorText = (status: number | undefined) =>
  managerError.value ||
  (status === 409
    ? 'Email или логин уже занят, у менеджера есть стадион или заявку уже обработали.'
    : undefined);
</script>

<template>
  <UContainer class="max-w-2xl py-6">
    <h1 class="text-2xl font-extrabold">Новый стадион</h1>
    <p class="mt-1 mb-4 text-stone-600">
      Стадион сразу появится в каталоге, проверка не нужна.
    </p>
    <CabinetLoadError v-if="error" @retry="refresh()" />
    <template v-else-if="data">
      <UAlert
        v-if="data.application"
        class="mb-4"
        color="neutral"
        variant="subtle"
        icon="i-lucide-inbox"
        :title="`По заявке: ${data.application.contactName}, ${formatPhone(data.application.phone)}`"
        :description="data.application.comment ?? undefined"
      />
      <UAlert
        v-else-if="applicationId"
        class="mb-4"
        color="warning"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        title="Заявка не найдена или уже обработана"
        :ui="{ title: 'text-stone-900' }"
      />
      <CabinetStadiumForm
        :stadium="prefill"
        :save="checkAndSave"
        :error-text="errorText"
        submit-label="Создать стадион"
      >
        <fieldset class="flex flex-col gap-4 border-b border-stone-200 pb-5">
          <legend class="mb-3 text-lg font-bold">Менеджер</legend>
          <USelect
            v-model="managerId"
            :items="managerItems"
            aria-label="Менеджер"
            size="xl"
            class="w-full"
          />
          <template v-if="managerId === NEW_MANAGER">
            <UFormField
              label="Email менеджера"
              required
              help="Для входа в кабинет"
            >
              <UInput
                v-model="manager.email"
                name="managerEmail"
                type="email"
                autocomplete="off"
                size="xl"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Логин менеджера" required>
              <UInput
                v-model="manager.username"
                name="managerUsername"
                autocomplete="off"
                size="xl"
                class="w-full"
              />
            </UFormField>
          </template>
          <p
            v-if="managerError"
            role="alert"
            class="text-sm font-semibold text-slot-rejected"
          >
            {{ managerError }}
          </p>
        </fieldset>
        <h2 class="text-lg font-bold">Стадион</h2>
      </CabinetStadiumForm>
    </template>
    <AdminPasswordResult
      :email="manager.email.trim()"
      :password="created?.temporaryPassword ?? null"
      @close="openStadium()"
    />
  </UContainer>
</template>
