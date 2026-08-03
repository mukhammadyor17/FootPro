# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## FootPro

SaaS для стадионов: автоматическое бронирование полей без участия админа в каждом действии.
Полное ТЗ и план этапов — @docs/plan.md

## Текущее состояние

Проект на самом старте: в `src/` пока только дефолтный Nest-скелет (`AppModule`/`AppController`/`AppService`), один коммит в истории. TypeORM, entities, миграции и фичи из структуры ниже **ещё не реализованы** — они описаны заранее как целевая архитектура, чтобы новый код сразу ложился правильно. Перед тем как предполагать, что что-то уже существует (entity, guard, cron, миграция), проверь `src/` — скорее всего, это следующий шаг, а не текущий код.

## Стек

- Backend: NestJS 11 + TypeORM + PostgreSQL (TypeORM и `pg` ещё не добавлены в зависимости — см. `package.json`)
- Frontend: Angular (admin + public), React Native (mobile)
- Общие типы: пакет `footpro-shared` (enum-ы, DTO)

## Целевая структура backend (src/)

```
core/        — конфиг, database module, guard-ы, exception filter (не знает о бизнес-логике)
shared/      — переиспользуемые DTO/decorators/utils между фичами
features/    — бизнес-модули: auth, accounts, stadiums, fields, bookings
migrations/  — TypeORM миграции
```

Каждая фича в `features/` — самостоятельный NestJS-модуль (controller + service + entity + dto).
Модули общаются друг с другом только через сервисы, не через прямой импорт чужих entity/repository.

## Ключевая бизнес-логика (bookings)

- Статусы: `reserved → confirmed | expired | cancelled`
- Бронь создаётся публично (`POST /bookings`) со статусом `reserved` и `reserved_until = now + 1h`
- Подтверждение (`PATCH /bookings/:id/confirm`) — только под JWT guard (админ)
- Cron (`bookings.cron.ts`) переводит просроченные `reserved` брони в `expired`
- Цена (`booking.price`) копируется из `field.pricePerHour` в момент создания брони и больше не пересчитывается

## Правила, которые нельзя нарушать

- Не менять `status` брони напрямую через repository — только через `BookingsService`, там бизнес-правила переходов
- Не трогать exclusion constraint (`no_overlapping_bookings`) без отдельной миграции — это единственная защита от двойных броней на уровне БД
- Constraint покрывает только статусы `reserved` и `confirmed` — `expired`/`cancelled` не блокируют слот
- Игроки не регистрируются — никаких `User`/`Player` сущностей, только `customer_name` + `customer_phone` в самой брони
- 1 аккаунт = 1 стадион — не проектировать под мультистадионность без явного запроса
- Не создавать лишние сущности сверх ERD (`accounts`, `stadiums`, `fields`, `bookings`) без явного обсуждения

## Команды

```
npm run start:dev    # backend в dev-режиме (watch)
npm run build        # nest build
npm run lint         # eslint --fix по src/apps/libs/test
npm run format        # prettier --write по src и test
npm run test          # unit-тесты (jest, rootDir src, *.spec.ts)
npm run test:watch    # unit-тесты в watch-режиме
npm run test:cov      # unit-тесты с покрытием
npm run test:e2e      # e2e (jest, test/*.e2e-spec.ts) — сюда войдёт тест на конфликт двойного бронирования
```

Один тест: `npx jest path/to/file.spec.ts` (unit) или `npx jest --config ./test/jest-e2e.json path/to/file.e2e-spec.ts` (e2e).

`migration:generate`/`migration:run` появятся вместе с настройкой TypeORM (этап 1 в docs/plan.md) — сейчас их нет в `package.json`.

## Конвенции кода

- DTO — через `class-validator`, без ручной валидации в контроллерах
- Даты — `timestamptz` в БД, `Date` в TS, без ручного форматирования в сервисах
- Ошибки конфликта БД (constraint violation) ловятся в `core/filters/http-exception.filter.ts` и превращаются в HTTP 409
- Prettier: одинарные кавычки, trailing comma везде (`.prettierrc`)
- ESLint: `typescript-eslint/recommendedTypeChecked` + prettier; `no-explicit-any` выключен, `no-floating-promises`/`no-unsafe-argument` — warn, а не error
