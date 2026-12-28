<script setup lang="ts">
import { DISTRICT_LABELS, type AdminStadium } from '@footpro/shared';

defineProps<{ stadium: AdminStadium; busy?: boolean }>();
defineEmits<{ approve: []; reject: [] }>();
</script>

<template>
  <article
    class="flex flex-col overflow-hidden rounded-lg border border-stone-200 bg-white"
  >
    <StadiumPhoto :src="stadium.photoUrl" :alt="stadium.name" />
    <div class="flex flex-1 flex-col gap-3 p-4">
      <div>
        <h2 class="text-lg font-bold">
          <NuxtLink :to="`/admin/stadiums/${stadium.id}`" class="underline">{{
            stadium.name
          }}</NuxtLink>
        </h2>
        <p class="text-sm text-stone-600">
          {{
            [
              stadium.district
                ? DISTRICT_LABELS[stadium.district]
                : 'Район не указан',
              stadium.address,
            ].join(' · ')
          }}
        </p>
      </div>
      <p v-if="stadium.description" class="text-sm break-words text-stone-700">
        {{ stadium.description }}
      </p>
      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt class="text-stone-500">Телефон</dt>
        <dd class="font-mono">
          <a
            v-if="stadium.phone"
            :href="`tel:+${stadium.phone}`"
            class="text-brand-600 underline"
            >{{ formatPhone(stadium.phone) }}</a
          >
          <template v-else>не указан</template>
        </dd>
        <dt class="text-stone-500">Полей</dt>
        <dd class="font-mono">{{ stadium.fieldsCount }}</dd>
        <dt class="text-stone-500">Менеджер</dt>
        <dd class="break-all">{{ stadium.manager.email }}</dd>
      </dl>
      <UAlert
        v-if="stadium.manager.isBlocked"
        color="neutral"
        variant="subtle"
        icon="i-lucide-lock"
        title="Менеджер заблокирован — в каталоге стадиона нет"
      />
      <UAlert
        v-if="stadium.rejectionReason"
        color="neutral"
        variant="subtle"
        icon="i-lucide-message-square-warning"
        :title="
          stadium.status === 'rejected'
            ? 'Причина отклонения'
            : 'Раньше отклонён'
        "
        :description="stadium.rejectionReason"
      />
      <div class="mt-auto flex flex-wrap gap-2 pt-1">
        <UButton
          v-if="stadium.status !== 'approved'"
          color="success"
          size="lg"
          icon="i-lucide-check"
          class="tap flex-1 justify-center"
          :disabled="busy"
          @click="$emit('approve')"
          >Одобрить</UButton
        >
        <UButton
          v-if="stadium.status !== 'rejected'"
          :color="stadium.status === 'approved' ? 'error' : 'neutral'"
          variant="outline"
          size="lg"
          class="tap flex-1 justify-center"
          :disabled="busy"
          @click="$emit('reject')"
          >{{
            stadium.status === 'approved' ? 'Снять с публикации' : 'Отклонить'
          }}</UButton
        >
      </div>
    </div>
  </article>
</template>
