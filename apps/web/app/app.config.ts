export default defineAppConfig({
  // Фон главной и страниц входа. Пусто — рисованный стадион.
  // ⚠️ Сейчас стоит графика Лиги чемпионов УЕФА: до публичного запуска заменить (docs/tz.md).
  backdrop: { photo: '/images/stadium.webp' },
  ui: {
    colors: {
      primary: 'cta', // главное действие — оранжевый
      secondary: 'brand', // брендовый зелёный
      neutral: 'stone', // текст, границы, фоны
      // Nuxt UI требует полную шкалу 50–950, а slot-* — одиночные цвета.
      // Берём стандартные шкалы Tailwind, а точные оттенки фиксируем через --ui-* в main.css.
      success: 'green',
      warning: 'amber',
      error: 'red',
      info: 'sky',
    },
  },
});
