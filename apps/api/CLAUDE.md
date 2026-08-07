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
core/        — конфиг, database module, guard-ы (включая RolesGuard), exception filter (не знает о бизнес-логике)
shared/      — переиспользуемые DTO/decorators/enums между фичами (включая UserRole)
features/    — бизнес-модули: auth, users, stadiums, fields, bookings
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
- Игроки не регистрируются — никаких `Player`-сущностей, только `customer_name` + `customer_phone` в самой брони
- Маркетплейс: много `User` с ролью `stadium_manager`, каждый — 1:1 со своим `Stadium` (`managerId`, unique). Не проектировать обратно под "1 аккаунт = 1 стадион"
- Не создавать лишние сущности сверх ERD (`users`, `stadiums`, `fields`, `bookings`) без явного обсуждения

## Роли и модерация

- Роли: `super_admin` (ровно один, `isSystem: true`) и `stadium_manager` (много, создаются через `POST /auth/register`)
- Публичная регистрация не может создать `super_admin` — только сид-скрипт `npm run db:seed:super-admin` (идемпотентный, email/пароль из `SUPER_ADMIN_EMAIL`/`SUPER_ADMIN_PASSWORD`)
- `User.isSystem` защищает единственного супер-админа от удаления и смены `role`/`isSystem`: проверка в `UsersService` (основная) + DB-триггер `trg_protect_system_user` (страховка, не наоборот)
- Стадион проходит модерацию: `status: pending → approved | rejected`. Создаёт менеджер (`pending`), одобряет/отклоняет только `super_admin` (`PATCH /stadiums/:id/approve|reject`). Публичный `GET /stadiums`/`GET /stadiums/:id` видят только `approved`
- Guard-ы применяются в порядке `@UseGuards(JwtAuthGuard, RolesGuard)` — `RolesGuard` читает `request.user.role`, который кладёт `JwtAuthGuard`/`JwtStrategy`, поэтому обязан идти вторым
- Разделение проверок: роль (может ли вызывающий вообще делать это действие) — на уровне `RolesGuard`/`@Roles()`; владение конкретной записью (это его стадион или нет) — на уровне сервиса, не guard'а

## Команды

```
npm run start         # backend в dev-режиме (nodemon + ts-node -r tsconfig-paths/register, watch src/)
npm run build         # nest build
npm run start:prod    # node dist/main (после build)
npm run lint          # eslint --fix по src/apps/libs/test
npm run format         # prettier --write по src и test
npm run test           # unit-тесты (jest, rootDir src, *.spec.ts)
npm run test:watch     # unit-тесты в watch-режиме
npm run test:cov       # unit-тесты с покрытием
npm run test:e2e       # e2e (jest, test/*.e2e-spec.ts) — включает тест на конфликт двойного бронирования
npm run migration:generate -- src/migrations/ИмяМиграции   # сгенерировать миграцию из diff entity/БД
npm run migration:run                                      # накатить миграции
npm run migration:revert                                   # откатить последнюю миграцию
npm run db:drop                                             # ⚠️ дропает всю схему БД — только для локальной разработки
npm run db:seed:super-admin                                 # идемпотентный сид супер-админа (SUPER_ADMIN_EMAIL/PASSWORD из env)
```

Один тест: `npx jest path/to/file.spec.ts` (unit) или `npx jest --config ./test/jest-e2e.json path/to/file.e2e-spec.ts` (e2e).

⚠️ У `migration:generate` путь — это путь+имя файла, а не просто имя. Без префикса `src/migrations/` TypeORM CLI создаст файл в корне проекта (относительно cwd), а не в папке миграций. Всегда: `npm run migration:generate -- src/migrations/Имя`.

## Конвенции кода

- DTO — через `class-validator`, без ручной валидации в контроллерах
- Даты — `timestamptz` в БД, `Date` в TS, без ручного форматирования в сервисах
- Ошибки конфликта БД (constraint violation) ловятся в `core/filters/http-exception.filter.ts` и превращаются в HTTP 409
- Prettier: одинарные кавычки, trailing comma везде (`.prettierrc`)
- ESLint: `typescript-eslint/recommendedTypeChecked` + prettier; `no-explicit-any` выключен, `no-floating-promises`/`no-unsafe-argument` — warn, а не error
