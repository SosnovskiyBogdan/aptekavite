# Аптека

Учебный проект: авторизация и регистрация, две таблицы (лекарства и поставщики) с добавлением
и удалением строк. Интерфейс на Material UI со светлой и тёмной темой.

Стек: React 19 + Vite (JavaScript), React Router, Redux Toolkit, Material UI (MUI), MUI X Data Grid.

## Запуск

```bash
npm install
npm run dev      # разработка, http://localhost:5173
npm run build    # сборка в папку dist
npm run preview  # предпросмотр сборки
npm run lint     # проверка кода
```

Тестовые аккаунты: `admin` / `admin123`, `user` / `user123` (или зарегистрируйте свой).

## Страницы

| Адрес        | Страница                                              |
| ------------ | ----------------------------------------------------- |
| `/login`     | авторизация                                           |
| `/register`  | регистрация                                           |
| `/`          | лекарства: таблица MUI (только для вошедших)          |
| `/suppliers` | поставщики: MUI Data Grid + модальное окно добавления |

## Тема Material UI

`src/theme/theme.js` — собственная тема: бирюзово-оранжевая палитра, шрифт Manrope, скругление 14px,
кнопки-«таблетки» с градиентом, AppBar с градиентом, светлая и тёмная версии.
Переключатель — в панели навигации; выбор запоминается в `localStorage`, по умолчанию берётся
системная тема. Таблица поставщиков (Data Grid) использует стандартный вид MUI и подхватывает тему.

## Структура

```
src/
├── theme/        theme.js, colorMode.js (контекст и хук), ColorModeProvider.jsx
├── store/        Redux: authSlice, medicinesSlice, suppliersSlice, index
├── models/       Medicine.js, Account.js
├── services/     MedicineService.js, AccountService.js — заглушки с данными в памяти
├── components/   Loading.jsx (Spinner, LoadingButton, LoadingBlock, LoadingOverlay),
│                 DeleteButtons.jsx, AddSupplierDialog.jsx, EntityForm.jsx, AsyncContent.jsx,
│                 SuppliersTable.jsx, MedicineTable.jsx, AddMedicineForm.jsx, Nav.jsx, ...
├── pages/        HomePage, SuppliersPage, LoginPage, RegisterPage
├── utils/        delay.js — имитация задержки сети
├── App.jsx       маршруты и защита страниц
└── main.jsx      точка входа
```

## Redux

- Слайсы `auth`, `medicines`, `suppliers`. Обычные редьюсеры пустые (кроме `logout` и `clearAuthError`),
  вся логика — в `extraReducers`: `builder.addCase` для `pending`, `fulfilled`, `rejected`
  каждого `createAsyncThunk`.
- Спиннеры привязаны к действиям: загрузка списка — на месте таблицы, добавление и удаление —
  на кнопках, вход и регистрация — окно загрузки. Ошибки выводятся отдельно и со спиннерами
  не конфликтуют.
- Мемоизированные селекторы (`createSelector`): сводки по складу и по поставщикам,
  признак «удаляется сейчас» с параметром id.

## Данные

Лекарства и аккаунты хранятся в заглушках в памяти и сбрасываются при обновлении страницы.
Поставщики загружаются запросом `fetch` к публичному API JSONPlaceholder (нужен интернет).

## Сервер-заглушка (Express)

В папке `server/` лежит отдельный Express-сервер (`GET/POST/DELETE /api/medicines`).
Сайт к нему не подключён. Запуск: `npm run server` (порт 3001).
