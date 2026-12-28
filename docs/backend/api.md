# API

Базовый адрес — `/api`. Полные схемы — Swagger `/api/docs`. Типы публичной части — `packages/shared`.

| Метод и путь | Доступ | Назначение |
| --- | --- | --- |
| `GET /health` | все | проверка API и базы |
| `POST /auth/register` | все | регистрация менеджера |
| `POST /auth/login` | все | вход, JWT на сутки |
| `GET /auth/me` | JWT | текущий пользователь |
| `GET /stadiums?district=` | все | каталог одобренных стадионов |
| `GET /stadiums/:id` | все | стадион и активные поля |
| `GET /stadiums/:id/availability?date=` | все | слоты всех полей за день |
| `GET /stadiums/:id/fields` | все | активные поля (фронт не использует) |
| `GET /fields/:id/schedule?date=` | все | расписание поля (фронт не использует) |
| `POST /stadiums` | менеджер | создать стадион, статус `pending` |
| `GET /stadiums/me`, `PATCH /stadiums/me` | JWT | свой стадион; смена названия возвращает на модерацию |
| `GET /stadiums/:id/review` | владелец или супер-админ | стадион со служебными полями |
| `PATCH /stadiums/:id/approve`, `/reject` | супер-админ | модерация |
| `GET /fields`, `POST /fields` | JWT | поля своего стадиона |
| `PATCH /fields/:id`, `DELETE /fields/:id` | JWT, владелец | изменить или удалить поле |
| `POST /bookings` | все | создать бронь; 409 — слот занят |
| `GET /bookings/:id` | все, UUID как токен | статус брони |
| `PATCH /bookings/:id/confirm`, `/cancel` | JWT, владелец | подтвердить или отменить; 409 — срок подтверждения истёк |
