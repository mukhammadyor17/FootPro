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
      link: [{ rel: 'icon', href: '/favicon.ico' }],
    },
  },

  css: ['~/assets/css/main.css'],

  // Тёмная тема заложена токенами, но включается позже (docs/design-system.md §10).
  colorMode: {
    preference: 'light',
    fallback: 'light',
  },

  // Бэкенд (NestJS) по умолчанию слушает :3000, поэтому фронт в dev — на :3001.
  devServer: {
    port: 3001,
  },

  runtimeConfig: {
    // Куда server/api/[...path].ts проксирует /api/**. Переопределяется NUXT_API_UPSTREAM.
    apiUpstream: 'http://localhost:3000',
    public: {
      apiBase: '/api',
    },
  },

  // Каталог показывает живую доступность — только SSR, без prerender.
  routeRules: {},

  compatibilityDate: '2026-06-30',

  fonts: {
    families: [
      { name: 'Manrope', weights: [400, 500, 600, 700, 800] },
      { name: 'JetBrains Mono', weights: [600, 700] },
    ],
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
