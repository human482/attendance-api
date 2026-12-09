# REST API для системы учёта посещаемости студентов

Курсовая работа по ПМ4 «Разработка браузерных приложений». Стек: Node.js (ES Modules), Express 5, Prisma ORM 7, PostgreSQL, JWT, Argon2id.

Репозиторий: https://github.com/human482/attendance-api

## Быстрый старт

Требуется: **Node.js ≥ 22.18**, **PostgreSQL ≥ 14**, Git.

```bash
git clone https://github.com/human482/attendance-api.git && cd attendance-api
npm install
cp .env.example .env            # впишите свой пароль PostgreSQL и JWT_SECRET
createdb -U postgres attendance_db   # или: CREATE DATABASE attendance_db; в psql
npx prisma generate
npx prisma migrate dev          # применяет миграции из prisma/migrations
npm run db:seed                 # тестовые данные
npm start                       # http://localhost:3000/api
npm test                        # 17 интеграционных тестов (Supertest)
```

После `npm start` откройте в браузере **http://localhost:3000/** — это веб-интерфейс (см. раздел «Сайт»). API доступен по адресу `/api`.

Тестовые учётные записи (после seed): `admin@college.kz / Admin12345` (admin), `ggg@college.gmail / gggg` (user).

## Сайт (веб-интерфейс)

Клиент на чистом JavaScript лежит в `public/` и раздаётся тем же сервером Express, отдельной сборки не нужно. Он работает только через REST API, токен хранится в `localStorage`.

У каждого раздела своя HTML-страница и свой скрипт:

| Страница           | Скрипт           | Назначение                        |
| ------------------ | ---------------- | --------------------------------- |
| `index.html`       | `js/login.js`    | вход и регистрация                |
| `lessons.html`     | `js/lessons.js`  | список занятий, фильтры, создание |
| `lesson.html?id=…` | `js/lesson.js`   | отметка посещаемости              |
| `groups.html`      | `js/groups.js`   | группы (управление — admin)       |
| `students.html`    | `js/students.js` | студенты (управление — admin)     |
| `reports.html`     | `js/reports.js`  | отчёт по группе                   |
| `users.html`       | `js/users.js`    | пользователи (только admin)       |

Стили лежат в `public/css/`, скрипты — в `public/js/`. Общие функции (запросы к API, токен, уведомления, диалоги) — в `public/js/app.js`.

| Раздел                                                                                | user (преподаватель)                        | admin    |
| ------------------------------------------------------------------------------------- | ------------------------------------------- | -------- |
| Вход / регистрация                                                                    | ✔ (регистрация создаёт только роль user)    | ✔        |
| Занятия: список, фильтры по группе и датам, создание                                  | ✔                                           | ✔        |
| Занятие: отметка статуса каждого студента, комментарий, сброс, «всех присутствующими» | на своих занятиях (чужие — только просмотр) | на любых |
| Изменение и удаление занятия                                                          | только своих                                | любых    |
| Группы и студенты: просмотр                                                           | ✔                                           | ✔        |
| Группы и студенты: добавление, изменение, удаление                                    | —                                           | ✔        |
| Отчёт о посещаемости группы с процентами                                              | ✔                                           | ✔        |
| Список пользователей                                                                  | —                                           | ✔        |

Сценарий для демонстрации: войти как `ggg@college.gmail` → «Занятия» → «Новое занятие» → открыть → отметить студентов → «Отчёты». Затем выйти и войти как `admin@college.kz`: появятся раздел «Пользователи» и кнопки управления группами и студентами.

## ER-диаграмма

![ER-диаграмма](docs/er-diagram.png)

```mermaid
erDiagram
  User ||--o{ Lesson : "ведёт (teacherId)"
  User ||--o{ Attendance : "отмечает (markedById)"
  Group ||--o{ Student : "содержит (groupId)"
  Group ||--o{ Lesson : "проводятся (groupId)"
  Lesson ||--o{ Attendance : "имеет (lessonId)"
  Student ||--o{ Attendance : "имеет (studentId)"
  User { int id PK
         string email UK
         string name
         string passwordHash
         Role role }
  Group { int id PK
          string name UK
          int course }
  Student { int id PK
            string fullName
            string studentCode UK
            int groupId FK }
  Lesson { int id PK
           string subject
           datetime date
           int groupId FK
           int teacherId FK }
  Attendance { int id PK
               int lessonId FK
               int studentId FK
               enum status
               string comment
               int markedById FK }
```

## Структура проекта

```
attendance-api/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.js
├── public/                  веб-интерфейс
│   ├── css/styles.css
│   ├── js/                  app.js (общий модуль) и скрипт каждой страницы
│   └── index.html, lessons.html, lesson.html, groups.html,
│       students.html, reports.html, users.html
├── src/
│   ├── config/              env.js, prisma.js
│   ├── controllers/         *.controllers.js — валидация входа, формирование ответа
│   │                        (auth, groups, students, lessons, attendance, reports)
│   ├── middleware/
│   │   ├── auth.middleware.js   requireAuth, requireRole
│   │   ├── errorHandler.js      AppError и обработчик ошибок
│   │   └── validate.js          parseId, validateBody
│   ├── routes/              index.js и *.routes.js (auth, users, groups,
│   │                        students, lessons, attendance, reports)
│   ├── services/            *.services.js — бизнес-логика и запросы Prisma
│   ├── app.js
│   └── server.js
├── tests/api.test.js
├── docs/er-diagram.png
├── .env.example
└── package.json
```

## Роли и права

| Действие                                            | guest |         user          | admin |
| --------------------------------------------------- | :---: | :-------------------: | :---: |
| register, login, health                             |   ✔   |           ✔           |   ✔   |
| GET группы, студенты, занятия, посещаемость, отчёты |   ✘   |           ✔           |   ✔   |
| POST/PATCH/DELETE группы и студенты                 |   ✘   |           ✘           |   ✔   |
| POST занятия и посещаемость                         |   ✘   | ✔ (на своих занятиях) |   ✔   |
| PATCH/DELETE занятия и отметки                      |   ✘   |      только свои      |   ✔   |
| GET /api/users                                      |   ✘   |           ✘           |   ✔   |

Защищённые маршруты требуют заголовок `Authorization: Bearer <accessToken>`.

## Формат ошибок

```json
{
  "error": {
    "status": 400,
    "message": "Ошибка валидации",
    "details": ["email: некорректный email"]
  }
}
```

Коды: 400 валидация, 401 нет/неверный токен, 403 нет прав, 404 не найдено, 409 конфликт (дубликат, нарушение связи), 500 внутренняя ошибка.

## Endpoints

Базовый URL: `http://localhost:3000/api`

### Аутентификация

| Метод и URL           | Доступ      | Назначение                       | Успех | Ошибки   |
| --------------------- | ----------- | -------------------------------- | ----- | -------- |
| `POST /auth/register` | guest       | Регистрация (роль всегда `user`) | 201   | 400, 409 |
| `POST /auth/login`    | guest       | Вход, выдача JWT                 | 200   | 400, 401 |
| `GET /auth/me`        | user, admin | Текущий пользователь             | 200   | 401      |
| `GET /users`          | admin       | Список пользователей             | 200   | 401, 403 |

`POST /auth/register` — Body: `{ "email": "t@college.kz", "name": "Иван Петров", "password": "Password123" }`
→ 201 `{ "id": 3, "email": "t@college.kz", "name": "Иван Петров", "role": "user", "createdAt": "..." }`

`POST /auth/login` — Body: `{ "email": "admin@college.kz", "password": "Admin12345" }`
→ 200 `{ "accessToken": "<jwt>", "user": { "id": 1, "email": "...", "name": "...", "role": "admin" } }`

### Группы (`/groups`)

| Метод и URL          | Доступ      | Назначение                                          | Успех | Ошибки                  |
| -------------------- | ----------- | --------------------------------------------------- | ----- | ----------------------- |
| `GET /groups`        | user, admin | Список групп с числом студентов                     | 200   | 401                     |
| `GET /groups/:id`    | user, admin | Группа **со студентами** (include)                  | 200   | 400, 401, 404           |
| `POST /groups`       | admin       | Создать. Body: `{ "name": "ПО-25-1", "course": 1 }` | 201   | 400, 401, 403, 409      |
| `PATCH /groups/:id`  | admin       | Изменить (любые поля body)                          | 200   | 400, 401, 403, 404, 409 |
| `DELETE /groups/:id` | admin       | Удалить (409, если есть студенты/занятия)           | 204   | 401, 403, 404, 409      |

### Студенты (`/students`)

| Метод и URL              | Доступ      | Назначение                                                                   | Успех | Ошибки                  |
| ------------------------ | ----------- | ---------------------------------------------------------------------------- | ----- | ----------------------- |
| `GET /students?groupId=` | user, admin | Список (фильтр по группе)                                                    | 200   | 400, 401                |
| `GET /students/:id`      | user, admin | Студент с группой                                                            | 200   | 400, 401, 404           |
| `POST /students`         | admin       | Body: `{ "fullName": "Тестов Тест", "studentCode": "S25001", "groupId": 1 }` | 201   | 400, 401, 403, 409      |
| `PATCH /students/:id`    | admin       | Изменить                                                                     | 200   | 400, 401, 403, 404, 409 |
| `DELETE /students/:id`   | admin       | Удалить                                                                      | 204   | 401, 403, 404           |

### Занятия (`/lessons`)

| Метод и URL                       | Доступ          | Назначение                                                                                                         | Успех | Ошибки             |
| --------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------ | ----- | ------------------ |
| `GET /lessons?groupId=&from=&to=` | user, admin     | Список с группой и преподавателем                                                                                  | 200   | 400, 401           |
| `GET /lessons/:id`                | user, admin     | Занятие со всеми отметками (include)                                                                               | 200   | 400, 401, 404      |
| `POST /lessons`                   | user, admin     | Body: `{ "subject": "Node.js", "date": "2026-12-08T09:00:00Z", "groupId": 1 }`; `teacherId` = текущий пользователь | 201   | 400, 401, 409      |
| `PATCH /lessons/:id`              | владелец, admin | Изменить                                                                                                           | 200   | 400, 401, 403, 404 |
| `DELETE /lessons/:id`             | владелец, admin | Удалить (вместе с отметками)                                                                                       | 204   | 401, 403, 404      |

### Посещаемость (`/attendance`) — основная сущность

| Метод и URL                                    | Доступ                  | Назначение                                                                    | Успех | Ошибки                  |
| ---------------------------------------------- | ----------------------- | ----------------------------------------------------------------------------- | ----- | ----------------------- |
| `GET /attendance?lessonId=&studentId=&status=` | user, admin             | Список с фильтрами                                                            | 200   | 400, 401                |
| `GET /attendance/:id`                          | user, admin             | Одна запись                                                                   | 200   | 400, 401, 404           |
| `POST /attendance`                             | владелец занятия, admin | Body: `{ "lessonId": 1, "studentId": 2, "status": "PRESENT", "comment": "" }` | 201   | 400, 401, 403, 404, 409 |
| `PATCH /attendance/:id`                        | автор отметки, admin    | Body: `{ "status": "LATE" }`                                                  | 200   | 400, 401, 403, 404      |
| `DELETE /attendance/:id`                       | автор отметки, admin    | Удалить                                                                       | 204   | 401, 403, 404           |

`status`: `PRESENT`, `ABSENT`, `LATE`, `EXCUSED`. Студент должен принадлежать группе занятия; пара (занятие, студент) уникальна.

### Отчёты

`GET /reports/groups/:groupId/attendance` (user, admin) → 200

```json
{
  "groupId": 1,
  "group": "ПО-23-1",
  "students": [
    {
      "studentId": 2,
      "fullName": "Ахметов Алихан",
      "PRESENT": 2,
      "ABSENT": 0,
      "LATE": 1,
      "EXCUSED": 0,
      "total": 3,
      "attendancePercent": 100
    }
  ]
}
```

## Примеры curl

```bash
TOKEN=$(curl -s -X POST localhost:3000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"admin@college.kz","password":"Admin12345"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).accessToken')
curl -i localhost:3000/api/groups                                   # 401 без токена
curl -H "Authorization: Bearer $TOKEN" localhost:3000/api/groups    # 200
```

## Безопасность

- Пароли хешируются Argon2id; `passwordHash` никогда не возвращается.
- Публичная регистрация всегда создаёт роль `user`; поле `role` из запроса игнорируется.
- Владелец ресурса определяется по `req.user.id` из проверенного JWT, а не из тела запроса.
- `.env` не попадает в репозиторий (`.gitignore`), образец — `.env.example`.

> Примечание: миграция `prisma/migrations/*_init` соответствует `schema.prisma`; при изменении схемы создавайте новую командой `npx prisma migrate dev --name <имя>`.

## Автор

Подковский Илья, группа 11 ТИС, колледж «Хекслет». Почта: ilapodkovskij@gmail.com
