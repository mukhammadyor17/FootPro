import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { Express } from 'express';
import { HttpExceptionFilter } from './core/filters/http-exception.filter';

/** Общая настройка приложения для main.ts и e2e-тестов. */
export function setupApp(app: INestApplication): void {
  // Сколько прокси перед API: от этого зависит req.ip, а значит и лимиты.
  (app.getHttpAdapter().getInstance() as Express).set(
    'trust proxy',
    Number(process.env.TRUST_PROXY ?? 0),
  );
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new HttpExceptionFilter());
}
