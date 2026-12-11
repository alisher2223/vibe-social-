# VIBE

Социальная сеть для общения и публикаций.

## Технологии
- React + TypeScript + Vite
- Supabase: Auth, PostgreSQL, Storage
- Адаптивный интерфейс для телефонов и компьютеров

## Запуск
1. Установите Node.js 20 или новее.
2. Выполните `npm install`.
3. Скопируйте `.env.example` в `.env` и заполните параметры Supabase.
4. Выполните `npm run dev`.

## Переменные окружения
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Никогда не помещайте секретный ключ Supabase в браузерный код.
