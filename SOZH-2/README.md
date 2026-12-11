# SkyFlight — әуе билеттерін брондау REST API (СӨЖ №2)

Node.js + Express 5 + EJS + SQLite (`node:sqlite`) негізіндегі веб-қызмет.
СӨЖ №1 жобасының жалғасы: JWT аутентификациясы, Admin/User рөлдері (RBAC), сыртқы API интеграциясы, Swagger құжаттамасы, Postman тесттері және Render-ге жариялау.

| | Сілтеме |
|---|---|
| Жарияланған сайт | `https://<сіздің-жобаңыз>.onrender.com` |
| Swagger (API Docs) | `https://<сіздің-жобаңыз>.onrender.com/api-docs` |
| OpenAPI JSON | `/openapi.json` |
| Postman Collection | `postman/SkyFlight.postman_collection.json` |

## Іске қосу (жергілікті)

Node.js **22.13+** қажет.

```powershell
npm install
copy .env.example .env      # Linux/macOS: cp .env.example .env
npm start
```

- Сайт: http://localhost:3000
- Swagger: http://localhost:3000/api-docs

> СӨЖ №1-дің ескі `data/skyflight.db` файлы болса, оны өшіріп тастаңыз — жаңа кестелер мен болашақ күндегі рейстермен қайта жасалады.

## Environment Variables

| Айнымалы | Мақсаты | Мысал |
|---|---|---|
| `PORT` | Сервер порты | `3000` |
| `JWT_SECRET` | JWT қолтаңба кілті (**құпия**) | ұзын кездейсоқ жол |
| `JWT_EXPIRES_IN` | Токен мерзімі | `2h` |
| `ADMIN_EMAIL` | Алғашқы admin email | `admin@skyflight.kz` |
| `ADMIN_PASSWORD` | Алғашқы admin құпиясөзі (**құпия**) | `Admin12345` |
| `WEATHER_API_URL` | Open-Meteo адресі (міндетті емес) | `https://api.open-meteo.com/v1/forecast` |
| `RATES_API_URL` | Валюта API адресі (міндетті емес) | `https://open.er-api.com/v6/latest` |

`.env` файлы `.gitignore`-да тұр — GitHub-қа жүктелмейді.

## Рөлдер (RBAC)

| Рөл | Не істей алады |
|---|---|
| **Гость** (токенсіз) | Рейстерді қарау, іздеу, ауа райы мен валюта бағамын көру |
| **User** | + билет брондау, **тек өз** брондауларын қарау / өзгерту / болдырмау |
| **Admin** | + барлық брондаулар, брондауды жою, рейс қосу/өзгерту/жою, пайдаланушыларға рөл беру |

Тіркелген әр пайдаланушы `user` рөлін алады. Admin `.env`-тегі `ADMIN_EMAIL`/`ADMIN_PASSWORD` арқылы автоматты жасалады. Рұқсаты жоқ әрекет → **403**, токен жоқ/жарамсыз → **401**.

## Endpoint-тер

| Әдіс | Endpoint | Қолжетімділік |
|---|---|---|
| POST | `/auth/register` | Барлығы |
| POST | `/auth/login` | Барлығы |
| GET | `/auth/me` | User, Admin |
| GET | `/api/flights` (`?from=&to=&date=`) | Барлығы |
| GET | `/api/flights/:id` | Барлығы |
| GET | `/api/flights/xml` | Барлығы |
| POST / PUT / DELETE | `/api/flights[/:id]` | Admin |
| GET | `/api/flights/:id/weather` | Барлығы — **сыртқы API (Open-Meteo)** |
| GET | `/api/flights/:id/price?currency=USD` | Барлығы — **сыртқы API (ExchangeRate-API)** |
| GET | `/api/bookings` | User (өзінікі), Admin (барлығы) |
| GET / PUT | `/api/bookings/:id` | Иесі немесе Admin |
| PATCH | `/api/bookings/:id/cancel` | Иесі немесе Admin |
| POST | `/api/bookings` | User, Admin |
| DELETE | `/api/bookings/:id` | Admin |
| GET | `/api/users` | Admin |
| PATCH | `/api/users/:id/role` | Admin |
| GET | `/api/admin/error-test` | Admin — 500 қатесін көрсетуге арналған демо |

## Сыртқы API интеграциясы

- **Open-Meteo** (`api.open-meteo.com`) — рейс баратын қаладағы қазіргі ауа райы.
- **ExchangeRate-API** (`open.er-api.com`) — билет бағасын теңгеден басқа валютаға аудару.

Екеуі де API кілтін талап етпейді. Сервис жауап бермесе (5 секунд timeout) API **503**, қате жауап берсе **502** қайтарады.

## HTTP статус кодтары

200 OK · 201 Created · 400 жарамсыз дерек · 401 токен жоқ/жарамсыз · 403 рұқсат жоқ · 404 табылмады · 409 қайталану · 500 сервер қатесі · 502/503 сыртқы сервис қатесі

## Тестілеу (Postman)

1. Postman → **Import** → `postman/SkyFlight.postman_collection.json`.
2. Коллекцияның **Variables** бөлімінде `baseUrl` мәнін қойыңыз (`http://localhost:3000` немесе Render адресі).
3. **Run collection** — 37 сұраныс ретімен орындалады, токендер автоматты сақталады.

## Deployment (Render)

1. Жобаны GitHub-қа жүктеңіз.
2. render.com → **New → Blueprint** → репозиторийді таңдаңыз (`render.yaml` автоматты оқылады).
   Немесе **New → Web Service**: Build `npm install`, Start `npm start`.
3. **Environment** бөлімінде `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` мәндерін енгізіңіз.
4. Deploy аяқталған соң `https://<атауы>.onrender.com/api-docs` ашылуын тексеріңіз.

> Render-дің тегін тарифінде диск уақытша: сервер қайта іске қосылғанда SQLite деректері бастапқы күйге оралады. Оқу жобасы үшін бұл қалыпты жағдай.

## Жоба құрылымы

```
app.js                 маршруттар
database.js            SQLite кестелері, admin seed
middleware/auth.js     JWT: authenticate (401), authorize (403)
services/external.js   Open-Meteo, ExchangeRate-API
docs/openapi.js        Swagger / OpenAPI 3.0
postman/               Postman Collection
views/, public/        EJS беттері, CSS, auth.js
```
