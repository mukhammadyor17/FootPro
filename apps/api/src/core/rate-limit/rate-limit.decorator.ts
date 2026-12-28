import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiTooManyRequestsResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ClientThrottlerGuard } from './client-throttler.guard';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

/** Лимиты с одного адреса. Считаются все попытки, в том числе неудачные. */
export const RATE_LIMITS = {
  login: { limit: 5, ttl: MINUTE },
  register: { limit: 5, ttl: HOUR },
  booking: { limit: 10, ttl: HOUR },
  application: { limit: 5, ttl: HOUR },
} as const;

/** Сверх лимита — 429 с заголовком Retry-After (секунды). */
export const RateLimit = (name: keyof typeof RATE_LIMITS) =>
  applyDecorators(
    UseGuards(ClientThrottlerGuard),
    Throttle({ default: RATE_LIMITS[name] }),
    ApiTooManyRequestsResponse({ description: 'Слишком много попыток' }),
  );
