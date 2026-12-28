<script setup lang="ts">
defineEmits<{ retry: [] }>();
</script>

<template>
  <UAlert
    color="error"
    variant="subtle"
    icon="i-lucide-wifi-off"
    title="Не удалось загрузить данные"
    :actions="[
      {
        label: 'Повторить',
        color: 'neutral',
        variant: 'outline',
        onClick: () => $emit('retry'),
      },
    ]"
  />
</template>
