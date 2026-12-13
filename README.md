# WebLarek. Плохой сервер

Репозиторий проекта: https://github.com/annamariat/bad-server

Проектная работа 19-го спринта Яндекс Практикума «Чиним сайт»: аудит безопасности интернет-магазина «Веб-ларёк» (Express, TypeScript, MongoDB, React) и исправление найденных уязвимостей. Для запуска нужен Docker с Compose.

## Запуск

Перед первым запуском создайте файлы окружения из примеров. В `backend/.env` замените секреты `AUTH_*_SECRET` и `CSRF_SECRET` на свои случайные строки.

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Запустите MongoDB, импортируйте товары и соберите проект.

```bash
docker compose up -d --wait mongo
docker compose exec -T mongo mongoimport --authenticationDatabase admin -u root -p example -d weblarek -c products --jsonArray < .dump/weblarek.products.json
docker compose up -d --build
```

Пароли теперь хранятся в виде хеша bcrypt, поэтому старые учётные записи из `.dump/weblarek.users.json` (с хешами md5) не подходят. Зарегистрируйте пользователей заново на http://localhost/register/, а администратору выдайте роль:

```bash
docker compose exec -T mongo mongosh weblarek --authenticationDatabase admin -u root -p example --eval 'db.users.updateOne({email: "admin@mail.ru"}, {$set: {roles: ["admin"]}})'
```

Откройте каталог на http://localhost/. Вход доступен на http://localhost/login/, админка — на http://localhost/admin/.

Если порт 80 занят, задайте другой, например `BAD_SERVER_HTTP_PORT=18018 docker compose up -d`, и откройте http://localhost:18018/.

## Что исправлено

| Уязвимость | Где была | Как закрыта |
| --- | --- | --- |
| XSS | Комментарий к заказу выводился в админке и профиле через `dangerouslySetInnerHTML` | Сервер экранирует HTML в комментарии (`validator.escape`), фронтенд выводит его только как текст. SVG больше нельзя загрузить. Заголовки безопасности через `helmet`. |
| CSRF | Любой сайт мог отправить запрос от имени пользователя | `GET /auth/csrf-token` выдаёт токен и кладёт секрет в httpOnly-куку `_csrf`. Все POST/PATCH/DELETE проверяют заголовок `X-CSRF-Token`. Выход из аккаунта теперь `POST /auth/logout`. CORS разрешён только для `ORIGIN_ALLOW`. |
| NoSQL-инъекции | Объект `status[$expr]...` из адреса целиком попадал в фильтр MongoDB | Запросы с ключами `$…` и `a.b` отклоняются (400). Статус, даты, числа и поле сортировки принимаются только строками из допустимого списка. Тела запросов проверяет `celebrate`/Joi. |
| Повышение прав | `PATCH /auth/me` и `PATCH /customers/:id` записывали в базу всё тело запроса, например `roles` | Обновляются только `name`, `phone`, `email`. Списки заказов, покупатели и загрузка файлов доступны только администратору (403 для остальных). |
| Переполнение буфера | Строки и тела запросов любой длины | Тело JSON не больше 10 КБ (413), длины всех полей ограничены, в заказе от 1 до 50 товаров, файл от 2 КБ до 10 МБ, `limit` в списках не больше 10. |
| ReDoS | Регулярка телефона с вложенными квантификаторами; строка поиска превращалась в RegExp как есть | Новая линейная регулярка телефона с ограничением длины. Поиск экранирует спецсимволы и ограничен 100 символами. |
| DDoS | Ограничений на число запросов не было | `rate-limiter-flexible`: не больше `RATE_LIMIT_POINTS` запросов за `RATE_LIMIT_DURATION` секунд с одного IP, затем блокировка на `RATE_LIMIT_BLOCK` секунд (429). Картинки кэшируются браузером на сутки. |
| Path Traversal | Своя раздача статики через `path.join(baseDir, req.path)`; файл сохранялся под именем от пользователя; путь к картинке товара брался из тела и передавался в `unlink` | Статику раздаёт `express.static`. Имя файла сервер генерирует сам (UUID). Путь к картинке проверяется регуляркой, при переносе и удалении берётся только `basename`. |
| Загрузка файлов | Проверялся только заголовок Content-Type | Содержимое проверяется через `sharp`: файл должен быть настоящим PNG, JPEG, GIF или WebP. |
| Хранение паролей | md5 без соли | bcrypt. Число активных refresh-токенов на пользователя ограничено. |

Также:
- `npm audit` для бэкенда — 0 уязвимостей. Обновлены mongoose 9, multer 2, celebrate 16, sharp 0.35, validator, nodemon; удалены неиспользуемые пакеты (faker, md5, unique-slug, mime-types, ts-node-dev).
- ESLint переведён на версию 10 с flat-конфигом (`backend/eslint.config.mjs`), линтер и `tsc` проходят без ошибок и предупреждений.

## Проверка

```bash
cd backend
npm run lint
npm run build
npm audit
```

Автотесты Практикума запускаются в GitHub Actions при каждом пуше (`.github/workflows/tests.yml`).
