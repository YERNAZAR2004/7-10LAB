const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'data', 'skyflight.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);

db.exec(`PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS airlines (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, code TEXT NOT NULL UNIQUE, country TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS flights (id INTEGER PRIMARY KEY, airline_id INTEGER NOT NULL REFERENCES airlines(id), flight_number TEXT NOT NULL UNIQUE, origin TEXT NOT NULL, destination TEXT NOT NULL, departure_date TEXT NOT NULL, departure_time TEXT NOT NULL, price REAL NOT NULL CHECK(price>0), seats INTEGER NOT NULL DEFAULT 60 CHECK(seats>=0), status TEXT NOT NULL DEFAULT 'Scheduled');
CREATE TABLE IF NOT EXISTS passengers (id INTEGER PRIMARY KEY, full_name TEXT NOT NULL, email TEXT NOT NULL, passport_number TEXT NOT NULL UNIQUE, phone TEXT);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('admin','user')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS bookings (id INTEGER PRIMARY KEY, booking_code TEXT NOT NULL UNIQUE, passenger_id INTEGER NOT NULL REFERENCES passengers(id), flight_id INTEGER NOT NULL REFERENCES flights(id), user_id INTEGER REFERENCES users(id), booking_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, seat_number TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Confirmed' CHECK(status IN ('Confirmed','Cancelled')), total_price REAL NOT NULL CHECK(total_price>0), UNIQUE(flight_id,seat_number));`);

// СӨЖ №1-дегі ескі деректер қорында bookings.user_id бағаны жоқ — қосамыз
const bookingCols = db.prepare('PRAGMA table_info(bookings)').all().map(c => c.name);
if (!bookingCols.includes('user_id')) db.exec('ALTER TABLE bookings ADD COLUMN user_id INTEGER REFERENCES users(id)');

if (!db.prepare('SELECT id FROM airlines LIMIT 1').get()) db.prepare('INSERT INTO airlines(name,code,country) VALUES (?,?,?)').run('SkyFlight', 'SF', 'Қазақстан');

// Бастапқы рейстер (бар рейстер мен брондаулар өзгермейді)
const sampleFlights = require('./data/seed.json');
const addSample = db.prepare('INSERT OR IGNORE INTO flights (airline_id,flight_number,origin,destination,departure_date,departure_time,price,seats) VALUES (1,?,?,?,?,?,?,?)');
for (const f of sampleFlights) addSample.run(f.flightNumber, f.from, f.to, f.departureDate, f.departureTime, f.price, 60);

// Алғашқы Admin пайдаланушы Environment Variables арқылы жасалады
const adminEmail = (process.env.ADMIN_EMAIL || 'admin@skyflight.kz').toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD || 'Admin12345';
if (!db.prepare('SELECT id FROM users WHERE email=?').get(adminEmail)) {
  db.prepare("INSERT INTO users(full_name,email,password_hash,role) VALUES(?,?,?,'admin')")
    .run('SkyFlight Admin', adminEmail, bcrypt.hashSync(adminPassword, 10));
}

module.exports = db;
