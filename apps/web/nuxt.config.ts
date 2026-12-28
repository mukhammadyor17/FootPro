// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@nuxt/image',
    '@nuxt/fonts',
    '@pinia/nuxt',
    '@vueuse/nuxt',
  ],

  devtools: {
    enabled: true,
  },

  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      ],
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
    },
  },

  css: ['~/assets/css/main.css'],

  // Только светлая тема: тёмная не свёрстана (docs/frontend/design-system.md §10).
  // Настройки preference: 'light' мало — её перебивает выбор темы, сохранённый в браузере.
  ui: {
    colorMode: false,
  },

  // API в dev слушает :3001.
  devServer: {
    port: 3000,
  },

  runtimeConfig: {
    // Куда server/api/[...path].ts проксирует /api/**. Переопределяется NUXT_API_UPSTREAM.
    apiUpstream: 'http://localhost:3001',
    public: {
      apiBase: '/api',
    },
  },

  // Каталог показывает живую доступность — только SSR, без prerender.
  // Вход и кабинет — только в браузере: индексировать и рендерить на сервере нечего.
  routeRules: {
    '/login': { ssr: false },
    '/register': { ssr: false },
    '/password': { ssr: false },
    '/cabinet': { ssr: false },
    '/cabinet/**': { ssr: false },
    '/admin': { ssr: false },
    '/admin/**': { ssr: false },
  },

  compatibilityDate: '2026-06-30',

  fonts: {
    families: [
      { name: 'Manrope', weights: [400, 500, 600, 700, 800] },
      { name: 'JetBrains Mono', weights: [600, 700] },
    ],
  },

  // Иконки — вне /api: на сервере /api/** уходит сразу в NestJS (ADR 0006).
  icon: {
    localApiEndpoint: '/_nuxt_icon',
  },

  image: {
    quality: 80,
  },

  // Форматирование — только Prettier; stylistic-правила ESLint выключены.
  eslint: {
    config: {
      stylistic: false,
    },
  },
});
