# DataHub — Зертханалық жұмыс №7

**Тақырыбы:** Node.js қосымшасын деректер қорларымен байланыстыру (MongoDB, MySQL, Sequelize).

Бұл жоба PDF тапсырмасындағы 6, 7 және 8-тарауларды бір толыққанды демонстрациялық веб-қосымшада орындайды. Жоба Nomad немесе басқа дипломдық жобаға тәуелді емес.

## 1. Қолданылған технологиялар

- Node.js + Express — сервер және REST API.
- MongoDB + Mongoose — құжаттық деректер қоры, схема және CRUD.
- MySQL + mysql2/promise — SQL сұраныстары, Promise API және Connection Pool.
- Sequelize ORM — модельдер, ассоциациялар және ORM сұраныстары.
- HTML, CSS, JavaScript — адаптивті веб-интерфейс.

## 2. Жобаны іске қосу (VS Code / Windows)

### Алдын ала орнату
1. Node.js LTS орнатыңыз: https://nodejs.org/
2. MongoDB Community Server орнатыңыз және MongoDB қызметін іске қосыңыз. Қосымша: MongoDB Compass.
3. MySQL Server 8 орнатыңыз. Қосымша: MySQL Workbench.
4. VS Code-та осы `datahub-lab7` бумасын ашыңыз.

### Деректер қорын дайындау
MySQL Workbench немесе MySQL командалық жолында `sql/create-database.sql` файлын орындаңыз. Бұл `datahub_lab7` деректер қорын жасайды.

### Node.js баптау
VS Code терминалында:

```bash
npm install
```

`.env.example` файлын көшіріп, `.env` деп атаңыз. MySQL құпиясөзін өз компьютеріңіздегі MySQL root құпиясөзіне сәйкестендіріңіз. Егер MySQL құпиясөзі бос болса, `MYSQL_PASSWORD=` қалдырыңыз.

Мысал:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/datahub_lab7
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=өз_құпиясөзіңіз
MYSQL_DATABASE=datahub_lab7
```

Серверді іске қосыңыз:

```bash
npm run dev
```

немесе:

```bash
npm start
```

Браузерден ашыңыз: **http://localhost:3000**

Алғашқы іске қосылғанда Sequelize қажетті кестелерді автоматты жасайды және демонстрациялық санаттар, тапсырмалар мен пайдаланушы профилін енгізеді.

## 3. Веб-қосымша мүмкіндіктері

### MongoDB бөлімі
- Mongoose схемасы және валидация.
- Жазбаларды қосу, тізімдеу, іздеу, өңдеу және жою.
- Санат пен басымдық бойынша сүзгілеу.
- `timestamps` арқылы жасалған/жаңартылған уақытын сақтау.

### MySQL бөлімі
- `mysql2/promise` арқылы қосылу.
- Connection Pool (`createPool`).
- `async/await` және Promise API.
- `SELECT`, `INSERT`, `UPDATE`, `DELETE` сұраныстары.
- SQL Injection қаупін азайту үшін параметрленген сұраныстар (`?`).

### Sequelize бөлімі
- `Category`, `Task`, `Tag`, `User`, `Profile` модельдері.
- Модельдерден кестелерді синхрондау.
- ORM арқылы CRUD.
- One-to-One: `User` — `Profile`.
- One-to-Many: `Category` — `Task`.
- Many-to-Many: `Task` — `Tag` (аралық `task_tags` кестесі).

## 4. Жобаның құрылымы

```text
datahub-lab7/
├── public/
│   ├── css/style.css
│   ├── js/app.js
│   └── index.html
├── sql/create-database.sql
├── src/
│   ├── config/       # MongoDB және MySQL конфигурациясы
│   ├── models/       # Mongoose және Sequelize модельдері
│   ├── routes/       # REST API маршруттары
│   └── server.js     # Express сервері
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## 5. API маршруттары

| Әдіс | Маршрут | Мақсаты |
|---|---|---|
| GET | `/api/health` | Қосылым күйі |
| GET | `/api/notes` | MongoDB жазбаларын алу |
| POST | `/api/notes` | MongoDB жазбасын қосу |
| PUT | `/api/notes/:id` | MongoDB жазбасын жаңарту |
| DELETE | `/api/notes/:id` | MongoDB жазбасын жою |
| GET | `/api/sql/tasks` | MySQL тапсырмаларын алу |
| POST | `/api/sql/tasks` | MySQL тапсырмасын қосу |
| PUT | `/api/sql/tasks/:id` | MySQL тапсырмасын жаңарту |
| DELETE | `/api/sql/tasks/:id` | MySQL тапсырмасын жою |
| GET | `/api/orm/tasks` | Sequelize тапсырмаларын алу |
| POST | `/api/orm/tasks` | Sequelize тапсырмасын қосу |
| PUT | `/api/orm/tasks/:id` | Sequelize тапсырмасын жаңарту |
| DELETE | `/api/orm/tasks/:id` | Sequelize тапсырмасын жою |
| GET | `/api/orm/relations` | Үш түрлі байланысты тексеру |

## 6. Тексеру реті

1. MongoDB және MySQL қызметтері қосулы екенін тексеріңіз.
2. Веб-сайттағы жүйе күйінен екі деректер қорының да қосылғанын көріңіз.
3. MongoDB бөлімінде жаңа жазба қосып, өңдеп, жойып көріңіз.
4. MySQL бөлімінде тапсырма қосып, оның тізімде пайда болғанын тексеріңіз.
5. Sequelize бөлімінде тапсырма қосып, санат пен тегті таңдаңыз.
6. `/api/orm/relations` адресін ашып, One-to-One, One-to-Many және Many-to-Many деректерін тексеріңіз.
7. Серверді тоқтатып қайта қосыңыз: деректер қорда сақталып қалуы керек.

## 7. Ескерту

MongoDB мен MySQL — екі бөлек деректер қоры, сондықтан олардың қызметтері жеке іске қосылуы керек. Sequelize осы жобада MySQL-мен жұмыс істейді. Егер қосылу қатесі шықса, ең алдымен `.env` мәндерін, MySQL паролін және екі сервердің іске қосылғанын тексеріңіз.

## Зертханалық жұмыс №8 — Валидация және қателерді өңдеу

Бұл нұсқа №7 жобасын кеңейтіп, PDF-тегі №8 зертханалық жұмыстың екі талабын орындайды.

### 1. Модельдер үшін валидация
- `src/validators/records.js` — MongoDB, MySQL және Sequelize үшін ортақ бизнес-ережелер.
- Міндетті тақырып, таңбалар саны, мәтін типі, басымдық, тапсырма күйі, күн форматы, санат ID және тегтер тексеріледі.
- `src/models/Note.js` — Mongoose схемасының `required`, `trim`, `maxlength`, `enum` шектеулері.
- Сервер жағындағы валидация браузер тексеруін айналып өткен сұраныстарды да тоқтатады.

### 2. HTTP бизнес-қателері
`src/middleware/AppError.js` және `src/middleware/errorHandler.js` барлық қателерді бірыңғай JSON форматқа келтіреді. Қолданылатын кодтар: 400, 401, 403, 404, 409, 422, 429, 500 және 503.

### Тексеру
1. `npm install` (егер бұрын орнатылмаса), `.env` параметрлерін тексеріңіз.
2. MongoDB және MySQL іске қосыңыз.
3. `npm run dev` арқылы серверді бастаңыз.
4. Сайттағы **«Валидация және қателер»** бөліміне кіріп, 9 HTTP кодын басып көріңіз.
5. MongoDB немесе MySQL жазбасын қосқанда тақырыпты бос қалдырып, 3 таңбадан қысқа атау енгізіп, серверлік валидацияны тексеріңіз.
6. Қате ID жіберіп, 400 жауабын; жоқ жазбаны сұрап, 404 жауабын тексеріңіз.

### Қате жауабының форматы
```json
{
  "success": false,
  "status": 422,
  "error": "VALIDATION_FAILED",
  "message": "Тақырып: кемінде 3 таңба болуы керек.",
  "path": "/api/notes",
  "timestamp": "2026-12-11T12:00:00.000Z"
}
```

**Ескерту:** `/api/lab8/errors/:code` — оқу мақсатындағы демонстрациялық endpoint. Ол 401 және 403 кодтарын мысал ретінде көрсетеді; жобаға толық пайдаланушы аутентификациясы мен рөлдік авторизация енгізілді дегенді білдірмейді. 429 үшін демонстрациялық endpoint үш реттен кейін шектеуді көрсетеді; жалпы API-ға IP бойынша минутына 120 сұраныс лимиті орнатылған.
