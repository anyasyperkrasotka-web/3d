# Ёлка желаний

Интерактивная 3D-ёлка, на которой гости оставляют пожелания в виде тегов. Next.js 16 (App Router), React 19, React Three Fiber, PostgreSQL (Drizzle ORM).

## Переменные окружения

Скопируйте `.env.example` в `.env.local` (или задайте в панели Vercel):

| Переменная | Назначение |
| --- | --- |
| `DATABASE_URL` | Строка подключения к PostgreSQL |
| `ADMIN_PASSWORD` | Пароль для входа в `/admin` (не короче 8 символов; пусто — вход отключён) |

Таблица `wishes` создаётся автоматически при первом запросе к базе (`CREATE TABLE IF NOT EXISTS` в `lib/db/index.ts`) — ручной запуск миграций не нужен.

## Локальный запуск

Требуется Node.js и pnpm (`packageManager: pnpm@12.3.4`).

```bash
pnpm install
pnpm dev
```

Проверки:

```bash
pnpm exec tsc --noEmit   # сборка Next.js игнорирует ошибки типов
pnpm build
```

## Деплой (Vercel)

Проект разворачивается автоматически при пуше в `main`. В настройках проекта Vercel должны присутствовать `DATABASE_URL` и `ADMIN_PASSWORD`. Отдельных build-команд или миграций не требуется.

## Страницы и API

- `/` — 3D-ёлка и список пожеланий.
- `/admin` — модерация (удаление пожеланий).
- `GET /api/wishes` — публичный список (последние 400).
- `POST /api/wishes` — добавить пожелание.
- `DELETE /api/wishes/[id]` — удалить пожелание (только для админа).
