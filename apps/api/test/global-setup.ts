import { execSync } from 'node:child_process';
import { e2eEnv } from './e2e-env';

/** Применяет миграции к тестовой базе один раз перед всеми e2e-тестами. */
export default function setup(): void {
  execSync('pnpm run migration:run', {
    stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, ...e2eEnv },
  });
}
