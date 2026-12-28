<script setup lang="ts">
/**
 * Ночной стадион с кромки поля — фон первого экрана и страниц входа.
 * Фото — из app.config.ts (`backdrop.photo`), файл в public/. Не задано — рисованный стадион.
 */
const photo = useAppConfig().backdrop.photo;
const uid = useId();
const id = (name: string) => `${name}-${uid}`;
const round = (n: number) => Math.round(n * 10) / 10;

/** Прожекторы вдоль края крыши; k > 1 сгущает их к дальнему концу, как в перспективе. */
function lamps(
  from: [number, number],
  to: [number, number],
  count: number,
  size: [number, number],
  k = 1.7
) {
  return Array.from({ length: count }, (_, i) => {
    const t = 1 - (1 - i / (count - 1)) ** k;
    return {
      x: round(from[0] + (to[0] - from[0]) * t),
      y: round(from[1] + (to[1] - from[1]) * t),
      r: round(size[0] + (size[1] - size[0]) * t),
    };
  });
}
const lights = [
  ...lamps([-10, 214], [352, 606], 26, [6.5, 2]),
  ...lamps([1610, 262], [1232, 606], 24, [6, 2]),
  ...lamps([372, 612], [1212, 612], 40, [1.8, 1.8], 1),
];

// Поле: ближний край внизу экрана, дальний — у трибуны. v: 0 — ближний, 1 — дальний.
const HORIZON = 628;
const at = (u: number, v: number) => {
  const y = HORIZON + (930 - HORIZON) / (1 + 3.4 * v);
  return `${round(800 + u * (y - HORIZON) * 5.6)},${round(y)}`;
};
const quad = (u: number, v0: number, v1: number) =>
  [at(-u, v0), at(u, v0), at(u, v1), at(-u, v1)].join(' ');
const stripes = Array.from({ length: 12 }, (_, i) => ({
  points: quad(1.25, i / 12, (i + 1) / 12),
  light: i % 2 === 0,
}));
const circle = Array.from({ length: 49 }, (_, i) => {
  const a = (i / 48) * Math.PI * 2;
  return at(Math.cos(a) * 0.24, 0.42 + Math.sin(a) * 0.12);
}).join(' ');
</script>

<template>
  <div class="absolute inset-0 overflow-hidden bg-brand-950" aria-hidden="true">
    <img
      v-if="photo"
      :src="photo"
      alt=""
      fetchpriority="high"
      class="size-full object-cover"
    />
    <svg
      v-else
      class="size-full"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMax slice"
    >
      <defs>
        <linearGradient :id="id('sky')" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" class="[stop-color:var(--color-brand-950)]" />
          <stop offset="0.8" class="[stop-color:var(--color-brand-900)]" />
        </linearGradient>
        <radialGradient :id="id('lamp')">
          <stop offset="0" stop-color="white" stop-opacity="0.95" />
          <stop offset="0.18" stop-color="white" stop-opacity="0.32" />
          <stop offset="1" stop-color="white" stop-opacity="0" />
        </radialGradient>
        <radialGradient :id="id('haze')">
          <stop
            offset="0"
            class="[stop-color:var(--color-brand-200)]"
            stop-opacity="0.5"
          />
          <stop
            offset="1"
            class="[stop-color:var(--color-brand-200)]"
            stop-opacity="0"
          />
        </radialGradient>
        <linearGradient :id="id('near')" x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0"
            class="[stop-color:var(--color-brand-950)]"
            stop-opacity="0"
          />
          <stop
            offset="1"
            class="[stop-color:var(--color-brand-950)]"
            stop-opacity="0.45"
          />
        </linearGradient>
        <filter :id="id('blur')" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="38" />
        </filter>
        <!-- Зрители: редкие точки разной яркости -->
        <pattern
          :id="id('crowd')"
          width="26"
          height="18"
          patternUnits="userSpaceOnUse"
        >
          <g fill="white">
            <circle cx="3" cy="4" r="1.1" opacity="0.32" />
            <circle cx="11" cy="3" r="1" opacity="0.14" />
            <circle cx="20" cy="5" r="1.1" opacity="0.22" />
            <circle cx="7" cy="12" r="1" opacity="0.2" />
            <circle cx="24" cy="14" r="1" opacity="0.12" />
          </g>
          <circle cx="16" cy="13" r="1.2" class="fill-cta-400" opacity="0.4" />
        </pattern>
      </defs>

      <rect width="1600" height="900" :fill="`url(#${id('sky')})`" />
      <g :filter="`url(#${id('blur')})`" class="fill-brand-600" opacity="0.28">
        <ellipse cx="520" cy="190" rx="330" ry="42" />
        <ellipse cx="980" cy="290" rx="380" ry="46" />
        <ellipse cx="760" cy="420" rx="300" ry="38" />
        <ellipse cx="1330" cy="120" rx="240" ry="36" />
      </g>
      <ellipse
        cx="800"
        cy="610"
        rx="900"
        ry="250"
        :fill="`url(#${id('haze')})`"
      />

      <!-- Трибуны: дальняя и две боковые -->
      <g class="fill-brand-950">
        <path d="M352 606H1232V700H352Z" />
        <path d="M-20 196L356 604V704L-20 800Z" />
        <path d="M1620 246L1228 604V704L1620 800Z" />
      </g>
      <g :fill="`url(#${id('crowd')})`">
        <path d="M356 628H1228V690H356Z" />
        <path d="M-20 360L350 640V694L-20 770Z" />
        <path d="M1620 390L1234 640V694L1620 770Z" />
      </g>
      <g class="stroke-brand-600" stroke-opacity="0.5" fill="none">
        <path d="M-20 196L356 604H1228L1620 246" stroke-width="3" />
        <path d="M-20 560L352 668H1232L1620 575" stroke-width="1.5" />
      </g>

      <!-- Газон -->
      <path
        d="M-20 900V772L352 694H1232L1620 772V900Z"
        class="fill-brand-800"
      />
      <polygon
        v-for="(s, i) in stripes"
        :key="i"
        :points="s.points"
        :class="s.light ? 'fill-brand-500' : 'fill-brand-600'"
      />
      <g fill="none" stroke="white" stroke-opacity="0.55" stroke-width="2.5">
        <polygon :points="quad(1.05, -0.1, 0.97)" />
        <polyline :points="circle" />
        <polyline :points="`${at(-1.05, 0.42)} ${at(1.05, 0.42)}`" />
        <polygon :points="quad(0.55, 0.78, 0.97)" stroke-width="1.5" />
      </g>
      <!-- Дальние ворота -->
      <path
        d="M752 698V668H848V698"
        fill="none"
        stroke="white"
        stroke-opacity="0.9"
        stroke-width="3"
      />

      <!-- Свет -->
      <g :fill="`url(#${id('lamp')})`">
        <circle
          v-for="(l, i) in lights"
          :key="i"
          :cx="l.x"
          :cy="l.y"
          :r="l.r * 6.5"
        />
      </g>
      <g fill="white">
        <circle
          v-for="(l, i) in lights"
          :key="i"
          :cx="l.x"
          :cy="l.y"
          :r="l.r"
        />
      </g>
      <rect y="640" width="1600" height="260" :fill="`url(#${id('near')})`" />
    </svg>
    <!-- Затемнение: белый текст поверх фото читается при любом кадре -->
    <div
      v-if="photo"
      class="absolute inset-0 bg-linear-to-b from-brand-950/75 via-brand-950/15 to-brand-950/60"
    />
  </div>
</template>
