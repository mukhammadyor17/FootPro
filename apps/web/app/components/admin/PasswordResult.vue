<script setup lang="ts">
/** Временный пароль показывается один раз: сервер хранит только хэш. */
const props = defineProps<{ email: string; password: string | null }>();
const emit = defineEmits<{ close: [] }>();
const toast = useToast();

const message = computed(
  () =>
    `FootPro, вход в кабинет: ${useRequestURL().origin}/login\nEmail: ${props.email}\nВременный пароль: ${props.password}`
);
async function copy() {
  try {
    await navigator.clipboard.writeText(message.value);
    toast.add({
      title: 'Скопировано — отправьте менеджеру',
      color: 'success',
      icon: 'i-lucide-check',
    });
  } catch {
    toast.add({
      title: 'Не удалось скопировать — выделите текст вручную',
      color: 'warning',
      icon: 'i-lucide-copy-x',
    });
  }
}
</script>

<template>
  <UModal
    :open="password !== null"
    title="Временный пароль"
    description="Показывается один раз. При первом входе менеджер сменит его на свой."
    :dismissible="false"
    @update:open="!$event && emit('close')"
  >
    <template #body>
      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        <dt class="text-stone-500">Email</dt>
        <dd class="break-all">{{ email }}</dd>
        <dt class="text-stone-500">Пароль</dt>
        <dd class="font-mono text-xl font-semibold select-all">
          {{ password }}
        </dd>
      </dl>
      <div class="mt-5 grid grid-cols-2 gap-2">
        <UButton
          size="lg"
          icon="i-lucide-copy"
          class="tap justify-center"
          @click="copy"
          >Скопировать</UButton
        >
        <UButton
          size="lg"
          color="neutral"
          variant="outline"
          class="tap justify-center"
          @click="emit('close')"
          >Готово</UButton
        >
      </div>
    </template>
  </UModal>
</template>
