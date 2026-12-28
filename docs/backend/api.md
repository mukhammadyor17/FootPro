# API

Базовый адрес — `/api`. Полные схемы — Swagger `/api/docs`. Типы — `packages/shared`.
JWT принимается из cookie или заголовка `Authorization: Bearer`.

Лимиты с одного адреса: `POST /auth/login` — 5 в минуту, `POST /auth/register` — 5 в час,
`POST /bookings` — 10 в час. Сверх лимита — 429 с заголовком `Retry-After` в секундах.

| Метод и путь | Доступ | Назначение |
| --- | --- | --- |
| `GET /health` | все | проверка API и базы |
| `POST /auth/register` | все | регистрация менеджера |
| `POST /auth/login` | все | вход: cookie `footpro_session` на 7 дней, тот же JWT в теле — для Swagger; 403 — аккаунт заблокирован |
| `POST /auth/logout` | все | стереть cookie |
| `GET /auth/me` | JWT | текущий пользователь |
| `GET /stadiums?district=` | все | каталог одобренных стадионов |
| `GET /stadiums/:id` | все | стадион и активные поля |
| `GET /stadiums/:id/availability?date=` | все | слоты всех полей за день |
| `GET /stadiums/:id/fields` | все | активные поля (фронт не использует) |
| `GET /fields/:id/schedule?date=` | все | расписание поля (фронт не использует) |
| `POST /stadiums` | менеджер | создать стадион, статус `pending` |
| `GET /stadiums/me`, `PATCH /stadiums/me` | JWT | свой стадион; смена названия возвращает на модерацию |
| `POST /stadiums/me/resubmit` | JWT | отклонённый стадион — снова на модерацию |
| `GET /stadiums/:id/review` | владелец или супер-админ | стадион со служебными полями |
| `PATCH /stadiums/:id/approve` | супер-админ | опубликовать |
| `PATCH /stadiums/:id/reject` | супер-админ | отклонить или снять с публикации; `reason` обязателен |
| `GET /admin/stadiums?status=` | супер-админ | стадионы с менеджером, числом полей и причиной отклонения |
| `GET /admin/users` | супер-админ | менеджеры и их стадионы |
| `PATCH /admin/users/:id/block`, `/unblock` | супер-админ | блокировка менеджера |
| `GET /fields`, `POST /fields` | JWT | поля своего стадиона |
| `PATCH /fields/:id`, `DELETE /fields/:id` | JWT, владелец | изменить или удалить поле; 409 — у поля есть брони |
| `POST /bookings` | все | создать бронь; 409 — слот занят |
| `GET /bookings/:id` | все, UUID как токен | статус брони |
| `GET /bookings?date=&status=` | JWT | брони своего стадиона; без даты — все незакончившиеся, ждущие первыми |
| `GET /bookings/availability?date=` | JWT | сетка своих активных полей, в том числе до одобрения |
| `POST /bookings/manual` | JWT | занять слот: бронь сразу `confirmed` |
| `PATCH /bookings/:id/confirm`, `/cancel` | JWT, владелец | подтвердить или отменить; 409 — срок подтверждения истёк |
