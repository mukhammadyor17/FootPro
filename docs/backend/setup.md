# Запуск и устройство

## Требования

Node 22, pnpm 11 (`corepack enable`), Docker — для Postgres.

## Первый запуск

```
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm db:up                                      # базы footpro и footpro_test, порт 5433
pnpm db:migrate
# в apps/api/.env задать SUPER_ADMIN_EMAIL и SUPER_ADMIN_PASSWORD, затем:
pnpm --filter @footpro/api db:seed:super-admin
pnpm dev
```

- Фронт — http://localhost:3000
- API — http://localhost:3001/api, проверка — `/api/health`, Swagger — `/api/docs`

Каталог сначала пуст. Кабинет — http://localhost:3000/register: создать аккаунт, стадион и поле.
Админки пока нет, поэтому одобрить стадион нужно через Swagger: войти супер-админом
(`POST /auth/login`) и вызвать `PATCH /stadiums/:id/approve`. Cookie у `localhost` общая для всех портов,
поэтому после этого войдите в кабинет заново.

Можно работать и со своим Postgres: поменять `DB_*` в `apps/api/.env`. Нужно расширение `btree_gist`.

## Переменные окружения

`apps/api/.env` (шаблон — `.env.example`, проверка при старте — `src/core/config/env.validation.ts`):

| Переменная | Назначение |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | подключение к Postgres |
| `PORT` | порт API, по умолчанию 3001 |
| `JWT_SECRET` | подпись токенов, от 16 символов |
| `COOKIE_SECURE` | `true` на сервере с HTTPS: cookie входа только по HTTPS |
| `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD` | только для сида супер-админа |

`apps/web/.env` необязателен: `NUXT_API_UPSTREAM` — адрес API, по умолчанию `http://localhost:3001`.

## Миграции

```
pnpm --filter @footpro/api migration:generate src/migrations/Имя
pnpm --filter @footpro/api migration:run
pnpm --filter @footpro/api migration:revert
```

Путь `src/migrations/` обязателен. Сгенерированный файл прочитать целиком. Объект, который есть в базе,
но не описан в entity, TypeORM предложит удалить — это ловит `test/schema.e2e-spec.ts` (ADR 0007).

## e2e-тесты

`pnpm test:e2e` применяет миграции к `footpro_test` и запускает тесты. Другая база —
`TEST_DB_HOST`, `TEST_DB_PORT`, `TEST_DB_USER`, `TEST_DB_PASSWORD`, `TEST_DB_NAME`; имя обязано
заканчиваться на `_test`.
