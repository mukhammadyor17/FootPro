<script setup lang="ts">
import {
  DISTRICT_LABELS,
  SURFACE_LABELS,
  type Availability,
  type CreateBookingDto,
  type CreatedBooking,
  type PublicField,
  type StadiumDetails,
} from '@footpro/shared';

const route = useRoute();
const router = useRouter();
const api = useApi();
const toast = useToast();

const id = computed(() => String(route.params.id));
const today = todayInStadiumTz();

// ── Выбор (дата / поле / слот) — в query URL, не в сторе ─────────────────
function setQuery(patch: Record<string, string | undefined>) {
  router.replace({ query: { ...route.query, ...patch } });
}
const date = computed({
  get: () =>
    isIsoDate(route.query.date) && route.query.date >= today
      ? route.query.date
      : today,
  set: (v: string) =>
    setQuery({ date: v === today ? undefined : v, slot: undefined }),
});

// ── Данные ──────────────────────────────────────────────────────────────
const { data: stadium, error: stadiumError } = await useAsyncData(
  () => `stadium:${id.value}`,
  () => api<StadiumDetails>(`/stadiums/${id.value}`)
);
if (stadiumError.value) {
  // 400 — кривой UUID в ссылке: для пользователя это тоже «не найден».
  const notFound = [400, 404].includes(errorStatus(stadiumError.value) ?? 0);
  throw createError({
    statusCode: notFound ? 404 : (errorStatus(stadiumError.value) ?? 500),
    message: notFound ? 'Стадион не найден' : 'Не удалось загрузить стадион',
    fatal: true,
  });
}

// Вся доступность за день — одним ответом; переключение полей без запросов.
const {
  data: availability,
  status: availabilityStatus,
  error: availabilityError,
  refresh: refreshAvailability,
} = await useAsyncData(
  () => `availability:${id.value}:${date.value}`,
  () =>
    api<Availability>(`/stadiums/${id.value}/availability`, {
      query: { date: date.value },
    }),
  { watch: [date] }
);

const fields = computed(() => stadium.value?.fields ?? []);
const fieldId = computed({
  get: () => {
    const q = String(route.query.field ?? '');
    if (fields.value.some((f) => f.id === q)) return q;
    // По ссылке из каталога (?slot=18:00) — первое поле, где этот час свободен.
    const wanted = route.query.slot;
    const withSlot = availability.value?.fields.find((f) =>
      f.slots.some((s) => s.start === wanted && s.status === 'free')
    );
    return withSlot?.fieldId ?? fields.value[0]?.id ?? '';
  },
  set: (v: string) => setQuery({ field: v, slot: undefined }),
});
const field = computed(() => fields.value.find((f) => f.id === fieldId.value));
const slots = computed(
  () =>
    availability.value?.fields.find((f) => f.fieldId === fieldId.value)
      ?.slots ?? []
);

const slotStart = computed<string | null>({
  get: () => {
    const q = route.query.slot;
    return typeof q === 'string' &&
      slots.value.some((s) => s.start === q && s.status === 'free')
      ? q
      : null;
  },
  set: (v) => setQuery({ field: fieldId.value, slot: v ?? undefined }),
});
const selectedSlot = computed(
  () => slots.value.find((s) => s.start === slotStart.value) ?? null
);
const freeCount = computed(
  () => slots.value.filter((s) => s.status === 'free').length
);

const fieldLabel = (f: PublicField) => `${f.name} · до ${f.capacity} игроков`;
const tabs = computed(() =>
  fields.value.map((f) => ({ label: fieldLabel(f), value: f.id }))
);
const location = computed(() =>
  [
    stadium.value?.district && DISTRICT_LABELS[stadium.value.district],
    stadium.value?.address,
  ]
    .filter(Boolean)
    .join(' · ')
);

// ── Бронирование ────────────────────────────────────────────────────────
const form = ref({ name: '', phone: '' });
const submitting = ref(false);
const conflictStart = ref<string | null>(null);
watch([date, fieldId], () => (conflictStart.value = null));

async function book(
  contact: Pick<CreateBookingDto, 'customerName' | 'customerPhone'>
) {
  if (!selectedSlot.value) return;
  submitting.value = true;
  const start = selectedSlot.value.start;
  try {
    const booking = await api<CreatedBooking>('/bookings', {
      method: 'POST',
      body: {
        fieldId: fieldId.value,
        startTime: toStadiumIso(date.value, start),
        ...contact,
      } satisfies CreateBookingDto,
    });
    await navigateTo(`/bookings/${booking.id}`);
  } catch (e) {
    const status = errorStatus(e);
    if (status === 409) {
      // Штатный сценарий: слот увели. Обновляем сетку, подсвечиваем, имя/телефон остаются в форме.
      conflictStart.value = start;
      slotStart.value = null;
      await refreshAvailability();
      toast.add({
        title: `${start} только что заняли`,
        description: 'Выберите другое время — ваши имя и телефон сохранены.',
        color: 'warning',
        icon: 'i-lucide-timer',
      });
    } else if (status === 400 || status === 404) {
      // Слот успел начаться, поле выключили или стадион снят с публикации.
      slotStart.value = null;
      await refreshAvailability();
      toast.add({
        title: 'Этот час уже недоступен',
        description: 'Расписание обновлено — выберите другое время.',
        color: 'warning',
        icon: 'i-lucide-calendar-x',
      });
    } else if (status === 429) {
      // Слот и форма остаются: можно подождать или позвонить на стадион.
      toast.add({
        title: 'Слишком много броней подряд',
        description: `${retryAfterText(e)} Или позвоните на стадион.`,
        color: 'warning',
        icon: 'i-lucide-hand',
      });
    } else {
      toast.add({
        title: 'Не удалось забронировать',
        description: 'Попробуйте ещё раз.',
        color: 'error',
        icon: 'i-lucide-circle-x',
      });
    }
  } finally {
    submitting.value = false;
  }
}

const formRef = ref<HTMLElement | null>(null);
watch(slotStart, (v) => {
  if (v && import.meta.client)
    nextTick(() =>
      formRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    );
});

useSeoMeta({ title: () => stadium.value?.name ?? 'Стадион' });
</script>

<template>
  <div v-if="stadium">
    <UContainer class="py-4 sm:py-6">
      <UButton
        to="/"
        variant="ghost"
        color="neutral"
        icon="i-lucide-arrow-left"
        class="tap -ml-2"
        >Все стадионы</UButton
      >

      <div class="mt-2 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div class="min-w-0">
          <StadiumPhoto
            :src="stadium.photoUrl"
            :alt="stadium.name"
            class="rounded-lg"
          />
          <h1 class="mt-4 text-2xl font-extrabold sm:text-3xl">
            {{ stadium.name }}
          </h1>
          <p class="mt-1 flex items-center gap-1 text-stone-600">
            <UIcon name="i-lucide-map-pin" class="size-4" />
            {{ location }}
          </p>
          <p v-if="stadium.description" class="mt-2 text-sm text-stone-600">
            {{ stadium.description }}
          </p>

          <UAlert
            v-if="!fields.length"
            class="mt-6"
            color="neutral"
            variant="subtle"
            icon="i-lucide-info"
            title="Стадион ещё не добавил поля"
            description="Загляните позже или позвоните на стадион."
          />

          <template v-if="fields.length">
            <h2 class="mt-6 mb-2 text-lg font-bold">Дата</h2>
            <DateStrip v-model="date" :today="today" />

            <template v-if="fields.length > 1">
              <h2 class="mt-6 mb-2 text-lg font-bold">Поле</h2>
              <UTabs
                v-model="fieldId"
                :items="tabs"
                :content="false"
                color="secondary"
                class="w-full"
              />
            </template>

            <div class="mt-6 mb-2 flex items-baseline justify-between gap-2">
              <h2 class="text-lg font-bold">Время</h2>
              <span v-if="field" class="text-sm text-stone-500">
                {{ SURFACE_LABELS[field.surface] }} ·
                {{ formatPrice(field.pricePerHour) }} / час
              </span>
            </div>

            <UAlert
              v-if="availabilityError"
              color="error"
              variant="subtle"
              icon="i-lucide-wifi-off"
              title="Не удалось загрузить расписание"
              :actions="[
                {
                  label: 'Повторить',
                  color: 'neutral',
                  variant: 'outline',
                  onClick: () => refreshAvailability(),
                },
              ]"
            />
            <div
              v-else-if="availabilityStatus === 'pending' && !availability"
              class="grid grid-cols-3 gap-2 sm:grid-cols-6"
            >
              <USkeleton v-for="i in 12" :key="i" class="h-12 rounded-md" />
            </div>
            <SlotGrid
              v-else
              v-model="slotStart"
              :slots="slots"
              :conflict-start="conflictStart"
              :class="availabilityStatus === 'pending' && 'opacity-60'"
            />
            <p
              v-if="!availabilityError && availability && !freeCount"
              class="mt-3 text-sm text-stone-600"
            >
              На эту дату свободных часов нет — попробуйте другой день или поле.
            </p>
          </template>
        </div>

        <aside ref="formRef" class="lg:sticky lg:top-20 lg:self-start">
          <div class="rounded-lg border border-stone-200 bg-white p-4">
            <h2 class="mb-3 text-lg font-bold">Бронь</h2>
            <BookingForm
              v-if="selectedSlot && field"
              v-model="form"
              :summary="`${formatDate(date)}, ${selectedSlot.start}–${selectedSlot.end} · ${field.name}`"
              :price="selectedSlot.price"
              :loading="submitting"
              @submit="book"
            />
            <p
              v-else-if="fields.length"
              class="flex items-center gap-2 text-sm text-stone-600"
            >
              <UIcon
                name="i-lucide-mouse-pointer-click"
                class="size-5 shrink-0"
              />
              Выберите свободный час в сетке — форма появится здесь.
            </p>
            <UButton
              v-if="stadium.phone"
              :to="`tel:+${stadium.phone}`"
              color="neutral"
              variant="outline"
              icon="i-lucide-phone"
              block
              class="tap mt-4 justify-center"
            >
              {{ formatPhone(stadium.phone) }}
            </UButton>
          </div>
        </aside>
      </div>
    </UContainer>
  </div>
</template>
