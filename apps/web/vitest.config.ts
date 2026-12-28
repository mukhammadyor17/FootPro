import { defineConfig } from 'vitest/config';

// Пока только чистые функции из app/utils. Для компонентов понадобится окружение
// @nuxt/test-utils — подключим вместе с первыми тестами компонентов.
export default defineConfig({
  test: { include: ['test/**/*.spec.ts'] },
});
