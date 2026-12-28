# CLAUDE.md — бэкенд (apps/api)

Общий контекст — в корневом `CLAUDE.md`, ТЗ — `docs/tz.md`, эндпоинты — `docs/backend/api.md`.

## Текущее состояние

Реализованы: auth (JWT), users с ролями, stadiums с модерацией, fields, bookings (+ cron просрочки), публичный каталог (`features/catalog`), миграции. Перед тем как предполагать, что что-то существует, проверь `src/`.

## Стек

NestJS 11, TypeORM, PostgreSQL 17, CommonJS, Jest (ADR 0001 и 0004). Типы контракта — `@footpro/shared`.

## Структура (src/)

```
core/        — конфиг, database module, guard-ы (включая RolesGuard), exception filter (не знает о бизнес-логике)
shared/      — переиспользуемые DTO/decorators/enums между фичами (включая UserRole)
features/    — бизнес-модули: auth, users, stadiums, fields, bookings, catalog, applications, admin
migrations/  — TypeORM миграции
setup-app.ts — префикс /api, валидация, фильтр ошибок: общие для main.ts и e2e
```

Каждая фича в `features/` — самостоятельный NestJS-модуль (controller + service + entity + dto).
Модули общаются друг с другом только через сервисы, не через прямой импорт чужих entity/repository.

## Ключевая бизнес-логика (bookings)

- Статусы: `reserved → confirmed | expired | cancelled`
- Бронь создаётся публично (`POST /bookings`) со статусом `reserved` и `reservedUntil = min(now + 1h, startTime)`
- `POST /bookings` отклоняет (400) слот в прошлом / уже начавшийся, не с начала часа, вне часов работы (08:00–23:00 по времени стадиона); поле должно быть активным, а стадион — `approved`
- Подтверждение (`PATCH /bookings/:id/confirm`) — только под JWT guard, владелец стадиона; просроченную `reserved` подтвердить нельзя (409), даже до запуска cron
- Cron (`bookings.cron.ts`) переводит просроченные `reserved` брони в `expired`
- Цена (`booking.price`) копируется из `field.pricePerHour` в момент создания брони и больше не пересчитывается

- Ручная бронь (`POST /bookings/manual`) — те же правила слота, сразу `confirmed`; цена — из поля
- Поле с бронями удалить нельзя: `FK_bookings_field` — `RESTRICT`, ответ 409

## Вход

- JWT в httpOnly-cookie `footpro_session` или в `Authorization: Bearer` (ADR 0008). `JwtStrategy.validate` читает пользователя из базы
- В `BookingsController` пути `availability` и `manual` объявлены до `:id`

## Публичный API для фронта (`features/catalog`, без авторизации)

- `GET /stadiums?district=` — одобренные стадионы: `priceFrom`, `fieldsCount`, `freeToday` (`HH:mm`), `nextFree` в пределах недели
- `GET /stadiums/:id` — профиль стадиона + активные поля
- `GET /stadiums/:id/availability?date=YYYY-MM-DD` — все поля за день одним ответом; статус слота `free | reserved | busy | past` считает сервер
- `GET /bookings/:id` — статус брони для игрока (UUID = токен доступа); просроченная `reserved` отдаётся как `expired` ещё до cron
- Публичные ответы не содержат `managerId` / `approvedById` / `status` стадиона — только через `toPublicStadium()`
- `CatalogModule` подключён в `AppModule` последним: его `GET /stadiums/:id` не должен перехватывать `GET /stadiums/me`
- Своих сущностей у каталога нет — он собирает данные через `StadiumsService` / `FieldsService` / `BookingsService`

## Время и локаль

- Стадионы в Шымкенте (Казахстан): единый пояс **Asia/Almaty, UTC+5, без DST** — хелперы в `shared/utils/stadium-time.ts`
- В БД `timestamptz`; локальные `YYYY-MM-DD` / `HH:mm` появляются только на границе публичного API
- Телефон стадиона хранится цифрами `7XXXXXXXXXX`; цены — в тенге

## Правила, которые нельзя нарушать

- Не менять `status` брони напрямую через repository — только через `BookingsService`, там бизнес-правила переходов
- Не трогать exclusion constraint (`no_overlapping_bookings`) без отдельной миграции — это единственная защита от двойных броней на уровне БД
- Constraint покрывает только статусы `reserved` и `confirmed` — `expired`/`cancelled` не блокируют слот
- Игроки не регистрируются — никаких `Player`-сущностей, только `customer_name` + `customer_phone` в самой брони
- Маркетплейс: много `User` с ролью `stadium_manager`, каждый — 1:1 со своим `Stadium` (`managerId`, unique). Не проектировать обратно под "1 аккаунт = 1 стадион"
- Не создавать лишние сущности сверх ERD (`users`, `stadiums`, `fields`, `bookings`, `applications`) без явного обсуждения

## Роли и модерация

- Роли: `super_admin` (ровно один, `isSystem: true`) и `stadium_manager` (много, создаются через `POST /auth/register`)
- Публичная регистрация не может создать `super_admin` — только сид-скрипт `pnpm --filter @footpro/api db:seed:super-admin` (идемпотентный, email/пароль из `SUPER_ADMIN_EMAIL`/`SUPER_ADMIN_PASSWORD`)
- `User.isSystem` защищает единственного супер-админа от удаления и смены `role`/`isSystem`: проверка в `UsersService` (основная) + DB-триггер `trg_protect_system_user` (страховка, не наоборот)
- Стадион проходит модерацию: `status: pending → approved | rejected`. Создаёт менеджер (`pending`), одобряет/отклоняет только `super_admin` (`PATCH /stadiums/:id/approve|reject`). Публичный `GET /stadiums`/`GET /stadiums/:id` видят только `approved`. Смена названия одобренного стадиона возвращает его в `pending`; остальные поля — без модерации. Отклонённый менеджер отправляет снова: `POST /stadiums/me/resubmit`
- Отклонение — только с причиной (`rejectionReason`). Блокировка менеджера (`blockedAt`) закрывает вход и скрывает стадион (ADR 0009)
- Публичные стадионы брать только через `findApproved` / `findApprovedById`: они учитывают и статус, и блокировку
- Guard-ы применяются в порядке `@UseGuards(JwtAuthGuard, RolesGuard)` — `RolesGuard` читает `request.user.role`, который кладёт `JwtAuthGuard`/`JwtStrategy`, поэтому обязан идти вторым
- Разделение проверок: роль (может ли вызывающий вообще делать это действие) — на уровне `RolesGuard`/`@Roles()`; владение конкретной записью (это его стадион или нет) — на уровне сервиса, не guard'а

## Команды

Из папки `apps/api` (из корня — с `pnpm --filter @footpro/api`). Запуск и окружение — `docs/backend/setup.md`.

```
pnpm dev                  dev-режим (nodemon + ts-node)
pnpm build / pnpm start   сборка и запуск собранного
pnpm lint / lint:fix      ESLint
pnpm test                 юнит-тесты (src/**/*.spec.ts)
pnpm test:e2e             e2e на базе footpro_test
pnpm migration:generate src/migrations/Имя
pnpm migration:run / migration:revert
pnpm db:drop              ⚠️ удаляет всю схему БД — только локально
pnpm db:seed:super-admin  сид супер-админа
```

Один тест: `pnpm exec jest path/to/file.spec.ts` или `pnpm exec jest --config ./test/jest-e2e.json path/to/file.e2e-spec.ts`.

⚠️ `migration:generate`: путь `src/migrations/` обязателен, результат нужно прочитать целиком. Внешние ключи, индексы и constraint описываются в entity теми же именами, что в миграции (`@ForeignKey`, `@Index`, `@Exclusion`), иначе следующая миграция их удалит; ловит `test/schema.e2e-spec.ts` (ADR 0007).

## Конвенции кода

- DTO — через `class-validator`, без ручной валидации в контроллерах
- Даты — `timestamptz` в БД, `Date` в TS, без ручного форматирования в сервисах
- Ошибки конфликта БД (constraint violation) ловятся в `core/filters/http-exception.filter.ts` и превращаются в HTTP 409
- Prettier: одинарные кавычки, trailing comma везде (`.prettierrc`)
- ESLint: `typescript-eslint/recommendedTypeChecked` + prettier; `no-explicit-any` выключен, `no-floating-promises`/`no-unsafe-argument` — warn, а не error
- `@footpro/shared` — только `import type`: у пакета нет сборки (ADR 0005). Меняешь ответ публичного API или enum — меняй и контракт; совпадение проверяет `src/shared/contract.ts`
- Новый e2e-тест настраивает приложение через `setupApp(app)`, пути — с `/api`
- Лимит на эндпоинт — `@RateLimit('…')`, числа в `core/rate-limit` (ADR 0010). В e2e лимиты выключены, их проверяет `test/rate-limit.e2e-spec.ts`
- `AdminService` не содержит бизнес-правил: вызывает методы сервисов фич без проверки владельца. Новое правило — в сервис фичи
- С временным паролем закрыто всё, кроме `@AllowTemporaryPassword()` (ADR 0011)
