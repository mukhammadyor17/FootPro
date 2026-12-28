/**
 * Окружение e2e: отдельная база footpro_test из docker-compose.
 * Тесты пересоздают супер-админа, поэтому базу разработки использовать нельзя.
 * dotenv не перезаписывает уже заданные переменные — .env сюда не попадает.
 */
export const e2eEnv: Record<string, string> = {
  DB_HOST: process.env.TEST_DB_HOST ?? 'localhost',
  DB_PORT: process.env.TEST_DB_PORT ?? '55433',
  DB_USER: process.env.TEST_DB_USER ?? 'footpro',
  DB_PASSWORD: process.env.TEST_DB_PASSWORD ?? 'footpro',
  DB_NAME: process.env.TEST_DB_NAME ?? 'footpro_test',
  JWT_SECRET: 'e2e-secret-e2e-secret-e2e-secret',
  // Лимиты проверяет rate-limit.e2e-spec, остальным тестам они мешают.
  RATE_LIMIT_ENABLED: 'false',
  TRUST_PROXY: '1',
};

if (!e2eEnv.DB_NAME.endsWith('_test')) {
  throw new Error(
    `e2e-тесты запускаются только на базе *_test, а не на "${e2eEnv.DB_NAME}"`,
  );
}

Object.assign(process.env, e2eEnv);
