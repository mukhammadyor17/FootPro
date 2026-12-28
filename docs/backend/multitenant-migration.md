# Задача: миграция FootPro backend на мультистадионную архитектуру

> Выполнено в августе 2026. Документ оставлен как история; пути и команды в нём прежние.
> Актуальное описание — `docs/tz.md` и `apps/api/CLAUDE.md`.

Проект переходит от модели "1 аккаунт = 1 стадион" к маркетплейсу:
несколько стадионов, роли пользователей, модерация публикации.

Прочитай `CLAUDE.md` и `docs/footpro-tz.md` перед началом — там общий контекст проекта.

## Контекст изменений

**Было:** `Account` (владелец) → `Stadium` (1:many, по факту 1:1) → `Field` → `Booking`

**Стало:**

- `User` вместо `Account`, с полем `role: 'super_admin' | 'stadium_manager'`
- `User.isSystem: boolean` — у единственного супер-админа `true`, защищён от удаления и смены роли
- `Stadium.managerId` — теперь строго `1:1` с `User` (unique constraint), не `1:many`
- `Stadium.status: 'pending' | 'approved' | 'rejected'` — модерация перед публикацией
- `Stadium.approvedById` / `approvedAt` — аудит одобрения (`onDelete: SET NULL`)
- Роли проверяются через `RolesGuard` + `@Roles()` декоратор (готовые файлы есть в `core/`)
- Бронирование (`Booking`) — без изменений, остаётся анонимным (имя + телефон)

Готовые файлы уже лежат в проекте:

- `src/features/users/entities/user.entity.ts`
- `src/features/stadiums/entities/stadium.entity.ts` (обновлён)
- `src/core/decorators/roles.decorator.ts`
- `src/core/guards/roles.guard.ts`
- `src/migrations/1700000100000-AddSystemUserProtection.ts` (защита is_system триггером в БД)

## Чек-лист задач

### 1. Переименование модуля accounts → users

- [ ] Переименовать папку `features/accounts/` → `features/users/`
- [ ] Обновить `AccountsModule` → `UsersModule`, `AccountsService` → `UsersService`
- [ ] Заменить все импорты `Account` → `User` по проекту (controllers, services, other entities)

### 2. UsersService — бизнес-правила

- [ ] `create()` — обычная регистрация создаёт только `role: stadium_manager`. Создать `super_admin` через публичный API нельзя — только через seed-скрипт.
- [ ] `update()` — если `user.isSystem === true`, запретить изменение полей `role` и `isSystem` (кинуть `ForbiddenException`)
- [ ] `remove()` — если `user.isSystem === true`, кинуть `ForbiddenException` ещё до похода в БД (DB-триггер — это страховка, не основная защита)

### 3. Seed-скрипт супер-админа

- [ ] Создать `src/core/database/super-admin.seed.ts`
- [ ] Скрипт идемпотентный: если супер-админ с `is_system: true` уже есть — ничего не делает
- [ ] Пароль и email — из переменных окружения (`SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`), не хардкодить
- [ ] Добавить npm-скрипт `db:seed:super-admin`

### 4. StadiumsModule — модерация

- [ ] `POST /stadiums` — создаёт стадион со `status: pending`, привязывает `managerId` из JWT (только role `stadium_manager`, и только если у него ещё нет стадиона — проверка на unique `manager_id` даст 409, обработать по-человечески)
- [ ] `PATCH /stadiums/:id/approve` — `@Roles(UserRole.SUPER_ADMIN)`, выставляет `status: approved`, `approvedById`, `approvedAt`
- [ ] `PATCH /stadiums/:id/reject` — `@Roles(UserRole.SUPER_ADMIN)`, выставляет `status: rejected`
- [ ] `GET /stadiums` — публичный, без авторизации, возвращает только `status: approved` (для лендинга-маркетплейса)
- [ ] `GET /stadiums/:id` (для менеджера, свой стадион) — под JWT, без проверки роли на уровне guard, но сервис должен убедиться, что `stadium.managerId === currentUser.id` (или роль `super_admin`)

### 5. Guards — порядок применения

- [ ] `RolesGuard` должен применяться ПОСЛЕ `JwtAuthGuard` (JwtAuthGuard кладёт `user` в `request`, RolesGuard его читает)
- [ ] На уровне контроллера: `@UseGuards(JwtAuthGuard, RolesGuard)`, а не наоборот

### 6. Миграции

- [ ] Сгенерировать миграцию переименования таблицы `accounts` → `users` + добавление колонок `role`, `is_system`
- [ ] Сгенерировать миграцию для новых колонок `stadiums`: `status`, `approved_by`, `approved_at`, и смену `account_id` → `manager_id` с добавлением `UNIQUE` constraint
- [ ] Миграция `1700000100000-AddSystemUserProtection.ts` уже готова — просто прогнать после миграции переименования

### 7. Тесты

- [ ] Unit-тест: `UsersService.remove()` кидает `ForbiddenException` для `isSystem: true`
- [ ] Unit-тест: `UsersService.update()` не даёт сменить `role` у системного пользователя
- [ ] E2E-тест: `stadium_manager` не может вызвать `PATCH /stadiums/:id/approve` (403)
- [ ] E2E-тест: попытка создать второй стадион тем же менеджером → 409

## Что НЕ трогать

- Модуль `bookings/` — логика брони не меняется вообще
- Exclusion constraint `no_overlapping_bookings` — не трогать
- `Field` entity — без изменений

## После завершения

Обнови `CLAUDE.md`:

- замени упоминания `accounts`/`Account` на `users`/`User`
- добавь секцию "Роли и модерация" с кратким описанием `super_admin` / `stadium_manager` и правил `is_system`
