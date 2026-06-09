# 📚 StudyShare — Платформа обмена учебными вещами

Веб-приложение для обмена и аренды учебных материалов между студентами.

---

## 🚀 Быстрый старт

### 1. Backend (Python/Flask)

```bash
cd backend
pip install -r requirements.txt
python seed.py        # Заполнить тестовыми данными (первый раз)
python server.py      # Запуск: http://localhost:5000
```

### 2. Frontend (React)

```bash
cd frontend
npm install
npm start             # Запуск: http://localhost:3000
```

> Оба сервера должны работать одновременно. Откройте два терминала в VS Code (Ctrl+`).

---

## 👤 Тестовые аккаунты (после seed.py)

| Email | Пароль | Роль |
|---|---|---|
| admin@studyshare.ru | admin123 | Администратор |
| maria@mail.ru | password123 | Пользователь |
| dmitry@mail.ru | password123 | Пользователь |
| anna@mail.ru | password123 | Модератор |

---

## 📡 API Эндпоинты

### Auth
| Метод | URL | Описание |
|---|---|---|
| POST | /auth/register | Регистрация |
| POST | /auth/login | Вход |
| GET | /auth/me | Текущий пользователь |

### Items
| Метод | URL | Описание |
|---|---|---|
| GET | /items?search=&category=&type=&sort= | Все объявления |
| GET | /items/:id | Одно объявление |
| POST | /items | Создать (auth) |
| PUT | /items/:id | Изменить (auth) |
| DELETE | /items/:id | Удалить (auth) |
| GET | /items/user/:id | Объявления пользователя |

### Requests
| Метод | URL | Описание |
|---|---|---|
| POST | /requests | Отправить заявку (auth) |
| GET | /requests | Входящие на мои объявления (auth) |
| GET | /requests/my | Мои отправленные заявки (auth) |
| PUT | /requests/:id | Принять/отклонить (auth) |
| DELETE | /requests/:id | Удалить заявку (auth) |

### Messages
| Метод | URL | Описание |
|---|---|---|
| GET | /messages/:userId | Переписка с пользователем (auth) |
| POST | /messages | Отправить сообщение (auth) |

---

## 🗄️ Структура БД

```
users          — id, name, email, password, role, avatar, created_at
items          — id, title, description, type(exchange/rent), status(active/closed), user_id, category_id, created_at
requests       — id, item_id, from_user_id, status(pending/accepted/rejected), message, created_at
messages       — id, from_user_id, to_user_id, content, created_at
categories     — id, name
```

---

## 🏗️ Структура проекта

```
studyshare/
├── backend/
│   ├── server.py          ← Flask приложение + все маршруты
│   ├── seed.py            ← Тестовые данные
│   └── requirements.txt
└── frontend/
    └── src/
        ├── context/AuthContext.js   ← JWT авторизация
        ├── pages/
        │   ├── Home.js             ← Лента + поиск + фильтры
        │   ├── Login.js / Register.js
        │   ├── Profile.js          ← Профиль + мои объявления
        │   ├── ItemDetail.js       ← Карточка + заявка
        │   ├── CreateItem.js       ← Создание объявления
        │   ├── MyRequests.js       ← Мои отправленные заявки
        │   └── IncomingRequests.js ← Управление входящими
        ├── components/Navbar.js
        ├── api.js          ← Axios instance
        ├── App.js          ← Роутинг
        └── index.css       ← Все стили
```
