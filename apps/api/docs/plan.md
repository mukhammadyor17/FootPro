# FootPro — техническое задание

## 1. Идея проекта

SaaS-платформа для стадионов, которая автоматизирует бронирование полей без участия администратора в каждом действии.

**Ключевая логика:**

- Игрок сам видит свободное время и создаёт бронь
- Бронь сразу получает статус `reserved`
- На подтверждение (оплату наличными/переводом на месте либо любым другим способом вне системы) даётся 1 час
- Админ вручную помечает бронь как `confirmed`
- Если час прошёл и админ не подтвердил — бронь автоматически становится `expired`

Система — источник истины, не администратор.

**Пользователи:**

- 1 аккаунт = 1 стадион (владелец/админ)
- Игроки не регистрируются — только `customer_name` и `customer_phone`

**Три клиента, один бэкенд:**

- Angular admin — приватная панель управления (защищена JWT)
- Angular public — лендинг + публичное бронирование
- React Native — мобильное приложение для игроков (то же самое, что public, но нативно)

---

## 2. Этапы разработки

### Этап 0 — Подготовка окружения

- Инициализация монорепозитория (Nx или Turborepo)
- Настройка Docker Compose: PostgreSQL, backend, frontend(s)
- Базовый CI (lint + build) — по желанию

### Этап 1 — База данных

- Финализация ERD: `accounts`, `stadiums`, `fields`, `bookings`
- TypeORM entities
- Миграция с `EXCLUDE USING gist` constraint против двойных броней
- Сиды (seed) для локальной разработки — тестовый стадион, поля

### Этап 2 — Backend: ядро (core)

- Конфигурация (env, database module, TypeORM config)
- Общие фильтры исключений, интерцепторы, pipes
- Swagger setup
- Health-check эндпоинт

### Этап 3 — Backend: Auth

- Регистрация/логин владельца стадиона
- JWT-стратегия + guard
- Хэширование пароля (bcrypt/argon2)

### Этап 4 — Backend: Stadiums & Fields

- CRUD стадиона (привязан к аккаунту)
- CRUD полей (surface, capacity, price_per_hour, is_active)
- Публичный эндпоинт получения расписания поля

### Этап 5 — Backend: Bookings (ядро системы)

- `POST /bookings` — публичное создание брони
- `PATCH /bookings/:id/confirm` — подтверждение (guard)
- `PATCH /bookings/:id/cancel` — отмена (guard)
- Обработка конфликта constraint → HTTP 409
- Cron job: expire просроченных `reserved` броней (`@nestjs/schedule`)

### Этап 6 — Backend: тестирование

- Unit-тесты сервисов (bookings — приоритет)
- E2E тест на конфликт двойного бронирования

### Этап 7 — Frontend: Angular public

- Лендинг стадиона
- Просмотр расписания поля (календарь/слоты)
- Форма бронирования (имя + телефон)
- Экран подтверждения брони с таймером

### Этап 8 — Frontend: Angular admin

- Логин
- Дашборд броней (сегодня/неделя)
- Управление полями
- Подтверждение/отмена брони вручную

### Этап 9 — Mobile: React Native

- Экран расписания (переиспользование логики API-клиента)
- Форма бронирования
- Push-уведомления (опционально, на будущее)

### Этап 10 — Общие типы и API-клиент

- Пакет `shared/types` — DTO, enum статусов, интерфейсы
- Общий API-клиент (axios/fetch wrapper) для Angular и RN

### Этап 11 — Деплой

- Docker-образы backend + frontend
- Переменные окружения по средам (dev/prod)
- Настройка базы в проде, миграции при деплое

---

## 3. Структура backend-проекта (NestJS)

```
footpro-backend/
├── src/
│   ├── core/                        # Инфраструктурный слой, не зависит от бизнес-логики
│   │   ├── config/
│   │   │   ├── database.config.ts
│   │   │   └── env.validation.ts
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts   # Ловит constraint-конфликт → 409
│   │   ├── interceptors/
│   │   │   └── logging.interceptor.ts
│   │   ├── guards/
│   │   │   └── jwt-auth.guard.ts
│   │   └── database/
│   │       └── typeorm.module.ts
│   │
│   ├── shared/                      # Переиспользуемые куски без привязки к фиче
│   │   ├── dto/
│   │   │   └── pagination.dto.ts
│   │   ├── decorators/
│   │   │   └── current-user.decorator.ts
│   │   └── utils/
│   │       └── date-range.util.ts
│   │
│   ├── features/                    # Бизнес-модули (фичи)
│   │   ├── auth/
│   │   │   ├── auth.module.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── strategies/
│   │   │   │   └── jwt.strategy.ts
│   │   │   └── dto/
│   │   │       ├── login.dto.ts
│   │   │       └── register.dto.ts
│   │   │
│   │   ├── accounts/
│   │   │   ├── accounts.module.ts
│   │   │   ├── accounts.service.ts
│   │   │   └── entities/
│   │   │       └── account.entity.ts
│   │   │
│   │   ├── stadiums/
│   │   │   ├── stadiums.module.ts
│   │   │   ├── stadiums.controller.ts
│   │   │   ├── stadiums.service.ts
│   │   │   ├── entities/
│   │   │   │   └── stadium.entity.ts
│   │   │   └── dto/
│   │   │       ├── create-stadium.dto.ts
│   │   │       └── update-stadium.dto.ts
│   │   │
│   │   ├── fields/
│   │   │   ├── fields.module.ts
│   │   │   ├── fields.controller.ts
│   │   │   ├── fields.service.ts
│   │   │   ├── entities/
│   │   │   │   └── field.entity.ts
│   │   │   └── dto/
│   │   │       ├── create-field.dto.ts
│   │   │       └── update-field.dto.ts
│   │   │
│   │   └── bookings/
│   │       ├── bookings.module.ts
│   │       ├── bookings.controller.ts
│   │       ├── bookings.service.ts
│   │       ├── bookings.cron.ts        # Expire job
│   │       ├── entities/
│   │       │   └── booking.entity.ts
│   │       └── dto/
│   │           ├── create-booking.dto.ts
│   │           └── confirm-booking.dto.ts
│   │
│   ├── migrations/
│   │   └── 1700000000000-AddBookingExclusionConstraint.ts
│   │
│   ├── app.module.ts
│   └── main.ts
│
├── test/
│   └── bookings.e2e-spec.ts
├── .env.example
├── docker-compose.yml
├── nest-cli.json
├── package.json
└── tsconfig.json
```

**Принцип разделения:**

- `core/` — вещи, без которых приложение не запустится: конфиг, БД, глобальные guard/filter. Не знает о бизнес-логике.
- `shared/` — переиспользуемые куски, которые могут понадобиться в двух и более фичах, но сами по себе не фича.
- `features/` — каждая папка — самостоятельный NestJS-модуль с собственным контроллером, сервисом, DTO и entity. Модули общаются друг с другом только через сервисы (импорт `Module`, не прямой импорт `Service` в обход `Module`).

---

## 4. Структура shared-типов (для фронтов)

```
footpro-shared/
├── src/
│   ├── enums/
│   │   ├── booking-status.enum.ts
│   │   └── field-surface.enum.ts
│   ├── dto/
│   │   ├── booking.dto.ts
│   │   ├── field.dto.ts
│   │   └── stadium.dto.ts
│   └── index.ts
├── package.json
└── tsconfig.json
```

Публикуется как приватный npm-пакет либо подключается через workspace (Nx/Turborepo) — переиспользуется и в Angular, и в React Native.

---

## 5. Что уже сделано на данный момент

- ✅ ERD и связи таблиц
- ✅ TypeORM entities (`Account`, `Stadium`, `Field`, `Booking`)
- ✅ Миграция с exclusion constraint

## 6. Следующий шаг

Разложить существующие entities по структуре `features/`, написать `core/` слой (конфиг БД, exception filter под constraint-конфликт), затем перейти к `AuthModule`.
