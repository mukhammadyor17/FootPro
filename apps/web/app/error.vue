<script setup lang="ts">
import type { NuxtError } from '#app';

const props = defineProps<{ error: NuxtError }>();
const notFound = computed(() => props.error.statusCode === 404);
useSeoMeta({ title: () => (notFound.value ? 'Не найдено' : 'Ошибка') });
</script>

<template>
  <UApp>
    <NuxtLayout>
      <UContainer class="flex flex-col items-center py-16 text-center">
        <BallIcon class="size-16 text-brand-600" />
        <h1 class="mt-4 text-2xl font-extrabold">
          {{
            notFound
              ? error.message || 'Страница не найдена'
              : 'Что-то пошло не так'
          }}
        </h1>
        <p class="mt-2 text-stone-600">
          {{
            notFound
              ? 'Возможно, ссылка устарела.'
              : 'Попробуйте обновить страницу чуть позже.'
          }}
        </p>
        <UButton
          color="primary"
          size="lg"
          class="tap mt-6"
          @click="clearError({ redirect: '/' })"
        >
          К стадионам
        </UButton>
      </UContainer>
    </NuxtLayout>
  </UApp>
</template>
