# Зертханалық жұмыс №7 — Деректер қорымен байланыстыру

Бұл жоба Node.js + Express арқылы MongoDB, MySQL және Sequelize-пен жұмыс істеуді көрсетеді.

## Қамтылған бөлімдер
- **MongoDB:** қосылу, құжат қосу/алу/жаңарту/жою, Mongoose схемасы, Express API.
- **MySQL:** `mysql2` арқылы қосылу, SQL сұраныстары, Promise/async-await, connection pool, Express API.
- **Sequelize:** MySQL-ге қосылу, модель анықтау, CRUD, `hasMany` / `belongsTo` байланысы.

## 1. Орнату
Node.js 18+ орнатыңыз. MongoDB және MySQL серверлері компьютерде іске қосулы болуы керек.

```bash
npm install
```

`.env.example` файлын `.env` деп көшіріп, өзіңіздің DB баптауларыңызды жазыңыз.

## 2. Деректер қорын дайындау
- MongoDB: жергілікті MongoDB серверін іске қосыңыз. `MONGO_URI` әдепкіде `mongodb://127.0.0.1:27017/lab7_db`.
- MySQL: `lab7_db` деректер қорын жасаңыз. Мысалы: `CREATE DATABASE lab7_db;`
- MySQL қолданушысы мен паролін `.env` ішіне енгізіңіз.

## 3. Іске қосу
```bash
npm run dev
```
Сервер `http://localhost:3007` адресінде ашылады.

## API мысалдары
| Әдіс | Маршрут | Мақсаты |
|---|---|---|
| GET | `/api/mongo/products` | MongoDB жазбаларын алу |
| POST | `/api/mongo/products` | MongoDB-ге жазба қосу |
| PUT | `/api/mongo/products/:id` | MongoDB жазбасын жаңарту |
| DELETE | `/api/mongo/products/:id` | MongoDB жазбасын жою |
| GET | `/api/mysql/products` | MySQL жазбаларын алу |
| POST | `/api/mysql/products` | MySQL-ге жазба қосу |
| GET | `/api/sequelize/products` | Sequelize арқылы алу |
| POST | `/api/sequelize/products` | Sequelize арқылы қосу |
| POST | `/api/sequelize/categories` | Категория құру |

POST сұраныстарының JSON үлгісі:
```json
{"name":"Travel Backpack","price":49.99,"category":"Travel"}
```

`/health` сервер күйін көрсетеді. Қосылымдар сәтсіз болса, сервер терминалында DB қатесі көрсетіледі. MongoDB, MySQL екеуі де іске қосылмаса, сәйкес API-лар жұмыс істемейді.
