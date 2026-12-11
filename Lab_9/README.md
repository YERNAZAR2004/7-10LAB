# Зертханалық жұмыс №9 — Аутентификация және авторизация

Express API: пайдаланушыны тіркеу, bcrypt арқылы пароль хэштеу, JWT арқылы кіру, Authentication Middleware және admin/customer рөлдері.

## Орнату және іске қосу
```bash
npm install
```
`.env.example` файлын `.env` деп көшіріп, міндетті түрде `JWT_SECRET` мәнін өзгертіңіз.
```bash
npm run seed:admin
npm run dev
```
Сервер: `http://localhost:3009`.

Деректер зертханалық нұсқада `data.json` файлына сақталады, сондықтан сервер қайта іске қосылғанда жоғалмайды. Бұл тәсіл демонстрацияға арналған; өндірісте MongoDB/MySQL сияқты деректер қорын пайдаланыңыз.

## Әдепкі әкімші
`.env` ішіндегі `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` арқылы `npm run seed:admin` командасы admin жасайды. Тіркелу endpoint-і клиент жіберген `role` мәнін елемейді және әрқашан `customer` рөлін береді.

## API маршруттары
| Әдіс | Маршрут | Қолжетімділік |
|---|---|---|
| POST | `/api/register` | Барлығы |
| POST | `/api/login` | Барлығы |
| GET | `/api/resources` | Барлығы |
| GET | `/api/profile` | Тек кірген пайдаланушы |
| POST | `/api/resources` | Тек admin |
| PUT | `/api/resources/:id` | Тек admin |
| DELETE | `/api/resources/:id` | Тек admin |

## Postman тесті
1. `POST /api/register` — `{ "name":"Ayan", "email":"ayan@example.com", "password":"Pass1234" }`.
2. `POST /api/login` — email/password жіберіп, жауаптағы `token` алыңыз.
3. `GET /api/profile` — Headers: `Authorization: Bearer TOKEN`.
4. Customer токенімен `POST /api/resources` жіберсеңіз, `403 Forbidden` аласыз.
5. `.env` admin деректерімен кіріп, admin токені арқылы ресурс қосыңыз/өзгертіңіз/өшіріңіз.
6. Токенсіз немесе жарамсыз токенмен профильге кірсеңіз, `401 Unauthorized` аласыз.

POST resource үлгісі:
```json
{"title":"Mongolia travel guide","description":"Travel information"}
```

## Қауіпсіздік ескертпесі
Бұл оқу жобасы. Өндірісте HTTPS, тұрақты деректер қоры, refresh-token айналымы, пароль саясаты, құпияларды қауіпсіз сақтау және аудит логтары қажет.
