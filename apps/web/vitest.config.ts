import { defineVitestConfig } from '@nuxt/test-utils/config';

// Окружение Nuxt поверх happy-dom: работают автоимпорты, роутер и Nuxt UI.
// API подменяется через registerEndpoint.
export default defineVitestConfig({
  test: {
    environment: 'nuxt',
    // Иконки в тестах не загружаются — это не ошибка.
    onConsoleLog: (log) => !log.includes('[Icon] failed to load icon'),
    include: ['test/**/*.spec.ts'],
  },
});
