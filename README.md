# VIBE — социальная сеть

VIBE — социальная платформа: профили, публикации, подписки, сообщества и личные сообщения.

## Стек
- React + TypeScript + Vite
- Supabase Auth, Postgres, Row Level Security, Storage, Realtime
- GitHub Actions + GitHub Pages

## Основные функции
- Регистрация и вход по email и паролю.
- Профиль: имя, username, город, описание.
- Лента публикаций, изображения, лайки, комментарии и удаление своих публикаций.
- Поиск людей и подписки.
- Создание сообществ и вступление в них.
- Личные диалоги и сообщения в реальном времени.
- Уведомления о подписках, лайках, комментариях и сообщениях.

## Локальный запуск
1. Установить Node.js 20 или новее.
2. Скопировать `.env.example` в `.env`.
3. Заполнить переменные Supabase URL и publishable key.
4. Выполнить:
   ```bash
   npm install
   npm run dev
   ```

## Переменные окружения
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

В публичном клиенте используется только publishable key. Service role key нельзя добавлять в frontend, GitHub Pages или публичные переменные.

## База данных
SQL-миграции находятся в `supabase/migrations`. В проекте включён RLS для таблиц с пользовательскими данными. Перед выпуском в production необходимо прогнать Supabase Security Advisors и проверить настройки Auth, email confirmation, Storage и Data API.

## Публикация
Workflow находится в `.github/workflows/deploy.yml`. В репозитории GitHub открой Settings → Pages → Build and deployment → Source и выбери GitHub Actions.

## Важно перед публичным запуском
Это активная разработка, не финальный production-релиз. Нужны полноценные проверки на нескольких тестовых аккаунтах, модерация контента, жалобы/блокировки, защита от спама, восстановление пароля, политика конфиденциальности и условия использования.
