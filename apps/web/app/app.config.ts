export default defineAppConfig({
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
