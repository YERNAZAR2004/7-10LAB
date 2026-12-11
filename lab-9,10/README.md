# SecureGate — Аутентификация және авторизация

Бұл жоба зертханалық жұмыс №9 талаптарына сәйкес жасалған. NOMAD немесе басқа дипломдық жобаға тәуелді емес — жеке, дербес оқу жобасы.

## 1. Қолданылған технологиялар

- **Node.js + Express** — сервер және REST API.
- **bcryptjs** — құпиясөзді хэштеу (12 salt rounds).
- **JSON Web Token (JWT)** — жүйеге кірген пайдаланушыны тану.
- **Middleware** — токенді және пайдаланушы рөлін тексеру.
- **JSON файлдары** — оқу мақсатындағы деректерді сақтау (`data/users.json`, `data/resources.json`).
- **HTML, CSS, JavaScript** — адаптивті клиенттік интерфейс.

## 2. VS Code-та іске қосу

1. ZIP архивін шығарыңыз.
2. VS Code → **File → Open Folder** → `auth_authorization_lab` бумасын таңдаңыз.
3. Терминал ашыңыз: **Terminal → New Terminal**.
4. Node.js орнатылғанын тексеріңіз:
   ```bash
   node -v
   npm -v
   ```
5. Тәуелділіктерді орнатыңыз:
   ```bash
   npm install
   ```
6. `.env.example` файлын көшіріп, көшірменің атын `.env` деп өзгертіңіз.
7. `.env` ішіндегі `JWT_SECRET` мәнін ұзын кездейсоқ құпия жолға ауыстырыңыз. Admin email және password мәндерін де өзіңіз орнатыңыз.
8. Әкімші аккаунтын жасаңыз:
   ```bash
   npm run seed:admin
   ```
9. Серверді іске қосыңыз:
   ```bash
   npm start
   ```
10. Браузерде ашыңыз: `http://localhost:3000`

Даму режимі:
```bash
npm run dev
```

## 3. Дайын әкімші аккаунты

Admin аккаунты `.env` ішіндегі `ADMIN_EMAIL` және `ADMIN_PASSWORD` мәндері арқылы seed скриптімен жасалады. Әдепкі үлгі:
- Email: `admin@example.com`
- Password: `Admin12345!`

**Маңызды:** бұл тек жергілікті оқу ортасына арналған үлгі. `.env` мәндерін өндірістік ортада міндетті түрде өзгертіңіз. `.env` файлын GitHub-қа жүктемеңіз.

## 4. Тіркелу және рөл қауіпсіздігі

`POST /api/register` сұранысы `name`, `email`, `password` қабылдайды. Клиент `role` жіберсе де, сервер оны елемейді: ашық тіркелген әр пайдаланушыға автоматты түрде `customer` рөлі беріледі. Бұл — тапсырмадағы маңызды қауіпсіздік талабы. `admin` рөлі тек сенімді серверлік `seed-admin.js` механизмі арқылы тағайындалады.

## 5. API маршруттары

| Әдіс | Маршрут | Қолжетімділік | Мақсаты |
|---|---|---|---|
| POST | `/api/register` | Барлығы | Пайдаланушы тіркеу |
| POST | `/api/login` | Барлығы | Кіру және JWT алу |
| GET | `/api/resources` | Барлығы | Ресурстар тізімі |
| GET | `/api/profile` | Аутентификациядан өткен | Жеке профиль |
| POST | `/api/resources` | Тек admin | Ресурс қосу |
| PUT | `/api/resources/:id` | Тек admin | Ресурсты өзгерту |
| DELETE | `/api/resources/:id` | Тек admin | Ресурсты жою |
| GET | `/api/admin/stats` | Тек admin | Әкімші статистикасы |
| GET | `/api/health` | Барлығы | Сервер күйін тексеру |

Қорғалған сұраныстарда HTTP header:
```http
Authorization: Bearer <JWT_TOKEN>
```

## 6. Postman арқылы тексеру

Base URL: `http://localhost:3000`

### 6.1 Customer тіркеу
`POST /api/register` → Body → raw → JSON:
```json
{
  "name": "Ayan User",
  "email": "ayan@example.com",
  "password": "User12345!"
}
```
Күтілетін нәтиже: **201 Created**. Жауапта құпиясөз хэші берілмейді.

### 6.2 Customer кіру
`POST /api/login`:
```json
{
  "email": "ayan@example.com",
  "password": "User12345!"
}
```
Күтілетін нәтиже: **200 OK**, жауапта `data.token` болады. Токенді көшіріп алыңыз.

### 6.3 Профильді ашу
`GET /api/profile` → Authorization → Bearer Token → customer токенін енгізіңіз.
Күтілетін нәтиже: **200 OK**.

### 6.4 Customer-мен admin әрекетін орындау
`POST /api/resources` → Bearer Token ретінде customer токенін қойыңыз:
```json
{
  "title": "Тест ресурсы",
  "description": "Рөлдік қолжетімділікті тексеру",
  "category": "Тест"
}
```
Күтілетін нәтиже: **403 Forbidden**.

### 6.5 Admin кіруі және ресурс қосу
Алдымен `.env` арқылы жасалған admin email/password көмегімен `POST /api/login` орындаңыз. Алынған admin токенін Bearer Token етіп орнатыңыз. Сол `POST /api/resources` сұранысы енді **201 Created** қайтарады.

### 6.6 Ресурсты өзгерту және жою
Жауаптағы `data.resource.id` мәнін көшіріп:
- `PUT /api/resources/:id` — JSON body арқылы жаңа `title`, `description` немесе `category` беріңіз. Күтілетін нәтиже: **200 OK**.
- `DELETE /api/resources/:id` — сол ID-мен жіберіңіз. Күтілетін нәтиже: **200 OK**.

### 6.7 Қате жағдайлар
| Сценарий | Күтілетін статус |
|---|---:|
| Міндетті өріс жоқ / қате email | 400 |
| Email қайталанған | 400 |
| Қате email немесе пароль | 401 |
| Токенсіз `/api/profile` | 401 |
| Жарамсыз JWT | 401 |
| Customer admin маршрутына кіреді | 403 |
| Admin ресурс қосады | 201 |

## 7. Жоба құрылымы

```text
auth_authorization_lab/
├── data/                     # Алғашқы іске қосқанда жасалады
├── public/
│   ├── index.html            # Интерфейс
│   ├── styles.css            # Дизайн және адаптивті стиль
│   └── app.js                # Frontend логикасы
├── scripts/
│   └── seed-admin.js         # Сенімді admin құру
├── src/
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   └── role.middleware.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   └── resource.routes.js
│   └── utils/
│       └── jsonStore.js
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

## 8. Тапсырма талаптарының орындалуы

- [x] `POST /api/register`: міндетті өрістерді тексеру.
- [x] Email форматын және қайталануын тексеру.
- [x] bcrypt арқылы парольді хэштеу.
- [x] Тіркеу кезінде әдепкі `customer` рөлін беру.
- [x] `POST /api/login`: email/password тексеру және JWT жасау.
- [x] Қате логинде `401 Unauthorized`.
- [x] Authentication middleware: Bearer токенді алу және JWT қолтаңбасын тексеру.
- [x] Тексерілген пайдаланушыны `req.user` ішіне жазу.
- [x] Authorization middleware: рөлді тексеру, рұқсат жоқ болса `403 Forbidden`.
- [x] Ашық ресурс, қорғалған профиль және admin-only CRUD маршруттары.
- [x] Браузер интерфейсі: тіркелу, кіру, профиль және admin панелі.
- [x] Postman арқылы тексеруге арналған нақты нұсқаулық.

## 9. Қауіпсіздік туралы ескерту

Бұл — зертханалық жұмысқа арналған шағын демонстрациялық жоба. Өндірістік жүйеде JSON файл орнына дерекқор, rate limiting, email verification, refresh-token rotation, CSRF/XSS қорғанысы, аудит журналы, HTTPS және қауіпсіз cookie сақтау стратегиясы қажет. Қазіргі демонстрация JWT токенін браузердің `localStorage` қоймасында сақтайды — бұл оқу мақсатындағы қарапайым тәсіл.
