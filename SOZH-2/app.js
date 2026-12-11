require('dotenv').config({ quiet: true });
const express = require('express');
const path = require('path');
const { randomBytes } = require('node:crypto');
const bcrypt = require('bcryptjs');
const swaggerUi = require('swagger-ui-express');
const db = require('./database');
const { signToken, authenticate, authorize } = require('./middleware/auth');
const { getWeather, convertPrice } = require('./services/external');
const openapi = require('./docs/openapi');

const app = express();
app.use(express.json());
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Көмекші функциялар ----------
const list = () => db.prepare('SELECT f.*,a.name AS airline FROM flights f JOIN airlines a ON a.id=f.airline_id ORDER BY departure_date,departure_time').all();
const getFlight = id => db.prepare('SELECT f.*,a.name AS airline FROM flights f JOIN airlines a ON a.id=f.airline_id WHERE f.id=?').get(id);
const getBooking = id => db.prepare(`SELECT b.*,p.full_name,p.email,p.passport_number,p.phone,f.flight_number,f.origin,f.destination,f.departure_date,f.departure_time FROM bookings b JOIN passengers p ON p.id=b.passenger_id JOIN flights f ON f.id=b.flight_id WHERE b.id=?`).get(id);
const publicUser = u => ({ id: u.id, full_name: u.full_name, email: u.email, role: u.role, created_at: u.created_at });
const fail = (status, message) => Object.assign(new Error(message), { status });
const wrap = fn => async (req, res, next) => { try { await fn(req, res, next); } catch (e) { next(e); } };
const isEmail = v => typeof v === 'string' && /^\S+@\S+\.\S+$/.test(v);

// User тек өз брондауын көреді/өзгертеді, Admin — барлығын
function ownBookingOr403(req) {
  const b = getBooking(req.params.id);
  if (!b) throw fail(404, 'Брондау табылмады');
  if (req.user.role !== 'admin' && b.user_id !== req.user.id) throw fail(403, 'Рұқсат жоқ: бұл брондау сізге тиесілі емес');
  return b;
}

// ---------- API құжаттамасы (Swagger) ----------
app.get('/openapi.json', (req, res) => res.json(openapi));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'SkyFlight API Docs', swaggerOptions: { persistAuthorization: true } }));

// ---------- EJS беттері ----------
app.get('/', wrap((req, res) => res.render('index', { flights: list(), query: req.query })));
app.get('/flights/:id', wrap((req, res) => { const flight = getFlight(req.params.id); if (!flight) throw fail(404, 'Рейс табылмады'); res.render('flight', { flight }); }));
app.get('/bookings', (req, res) => res.render('bookings'));
app.get('/login', (req, res) => res.render('login'));
app.get('/admin', (req, res) => res.render('admin')); // бет ашық, ал деректер API-де тек Admin токенімен беріледі

// ---------- 2.1 Аутентификация ----------
app.post('/auth/register', wrap(async (req, res) => {
  const { full_name, email, password } = req.body || {};
  if (typeof full_name !== 'string' || full_name.trim().length < 2) throw fail(400, 'Аты-жөні кемінде 2 таңба болуы керек');
  if (!isEmail(email)) throw fail(400, 'Email қате');
  if (typeof password !== 'string' || password.length < 6) throw fail(400, 'Құпиясөз кемінде 6 таңба болуы керек');
  const normalized = email.trim().toLowerCase();
  if (db.prepare('SELECT id FROM users WHERE email=?').get(normalized)) throw fail(409, 'Бұл email бұрын тіркелген');
  const hash = await bcrypt.hash(password, 10); // құпиясөз bcrypt арқылы хэшталады
  // Рөлді клиент таңдай алмайды — жаңа пайдаланушы әрқашан 'user'
  const r = db.prepare("INSERT INTO users(full_name,email,password_hash,role) VALUES(?,?,?,'user')").run(full_name.trim(), normalized, hash);
  const user = db.prepare('SELECT * FROM users WHERE id=?').get(Number(r.lastInsertRowid));
  res.status(201).json({ message: 'Тіркелу сәтті өтті', token: signToken(user), user: publicUser(user) });
}));

app.post('/auth/login', wrap(async (req, res) => {
  const { email, password } = req.body || {};
  if (!isEmail(email) || typeof password !== 'string') throw fail(400, 'Email және құпиясөз міндетті');
  const user = db.prepare('SELECT * FROM users WHERE email=?').get(email.trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password, user.password_hash))) throw fail(401, 'Email немесе құпиясөз қате');
  res.json({ message: 'Жүйеге кіру сәтті', token: signToken(user), user: publicUser(user) });
}));

app.get('/auth/me', authenticate, wrap((req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);
  if (!user) throw fail(401, 'Пайдаланушы табылмады');
  res.json(publicUser(user));
}));

// ---------- Рейстер (ашық оқу, басқару — тек Admin) ----------
app.get('/api/flights/xml', wrap((req, res) => { const esc = s => String(s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c])); const xml = '<?xml version="1.0" encoding="UTF-8"?><flights>' + list().map(f => `<flight><id>${f.id}</id><number>${esc(f.flight_number)}</number><origin>${esc(f.origin)}</origin><destination>${esc(f.destination)}</destination></flight>`).join('') + '</flights>'; res.type('application/xml').send(xml); }));
app.get('/api/flights', wrap((req, res) => { let rows = list(); if (req.query.from) rows = rows.filter(f => f.origin.toLowerCase().includes(String(req.query.from).toLowerCase())); if (req.query.to) rows = rows.filter(f => f.destination.toLowerCase().includes(String(req.query.to).toLowerCase())); if (req.query.date) rows = rows.filter(f => f.departure_date === req.query.date); res.json(rows); }));
app.get('/api/flights/:id', wrap((req, res) => { const f = getFlight(req.params.id); if (!f) throw fail(404, 'Рейс табылмады'); res.json(f); }));

function validateFlight(body) {
  const { flight_number, origin, destination, departure_date, departure_time, price, seats } = body || {};
  if (typeof flight_number !== 'string' || !flight_number.trim() || typeof origin !== 'string' || !origin.trim() || typeof destination !== 'string' || !destination.trim()) throw fail(400, 'flight_number, origin, destination міндетті');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(departure_date || '') || !/^\d{2}:\d{2}$/.test(departure_time || '')) throw fail(400, 'Күн YYYY-MM-DD, уақыт HH:MM форматында болуы керек');
  if (!(Number(price) > 0)) throw fail(400, 'Баға оң сан болуы керек');
  const s = seats === undefined ? 60 : Number(seats);
  if (!Number.isInteger(s) || s < 0) throw fail(400, 'Орын саны теріс емес бүтін сан болуы керек');
  return [flight_number.trim(), origin.trim(), destination.trim(), departure_date, departure_time, Number(price), s];
}
app.post('/api/flights', authenticate, authorize('admin'), wrap((req, res) => {
  if (req.body?.departure_date < new Date().toISOString().slice(0, 10)) throw fail(400, 'Өткен күнге рейс қосуға болмайды');
  const r = db.prepare('INSERT INTO flights(airline_id,flight_number,origin,destination,departure_date,departure_time,price,seats) VALUES(1,?,?,?,?,?,?,?)').run(...validateFlight(req.body));
  res.status(201).json(getFlight(Number(r.lastInsertRowid)));
}));
app.put('/api/flights/:id', authenticate, authorize('admin'), wrap((req, res) => {
  if (!getFlight(req.params.id)) throw fail(404, 'Рейс табылмады');
  db.prepare('UPDATE flights SET flight_number=?,origin=?,destination=?,departure_date=?,departure_time=?,price=?,seats=? WHERE id=?').run(...validateFlight(req.body), req.params.id);
  res.json(getFlight(req.params.id));
}));
app.delete('/api/flights/:id', authenticate, authorize('admin'), wrap((req, res) => {
  const f = getFlight(req.params.id); if (!f) throw fail(404, 'Рейс табылмады');
  if (db.prepare('SELECT id FROM bookings WHERE flight_id=? LIMIT 1').get(f.id)) throw fail(409, 'Бұл рейске брондаулар бар, алдымен оларды жойыңыз');
  db.prepare('DELETE FROM flights WHERE id=?').run(f.id);
  res.json({ message: 'Рейс жойылды', id: f.id });
}));
app.get('/api/airlines', wrap((req, res) => res.json(db.prepare('SELECT * FROM airlines').all())));

// ---------- 2.3 Сыртқы API интеграциясы ----------
app.get('/api/flights/:id/weather', wrap(async (req, res) => {
  const f = getFlight(req.params.id); if (!f) throw fail(404, 'Рейс табылмады');
  const weather = await getWeather(f.destination);
  res.json({ flight_id: f.id, flight_number: f.flight_number, destination: f.destination, weather });
}));
app.get('/api/flights/:id/price', wrap(async (req, res) => {
  const f = getFlight(req.params.id); if (!f) throw fail(404, 'Рейс табылмады');
  const price = await convertPrice(f.price, req.query.currency);
  res.json({ flight_id: f.id, flight_number: f.flight_number, ...price });
}));

// ---------- Брондаулар (тек тіркелген пайдаланушы) ----------
app.get('/api/bookings', authenticate, wrap((req, res) => {
  const base = 'SELECT b.*,p.full_name,f.flight_number,f.origin,f.destination,f.departure_date FROM bookings b JOIN passengers p ON p.id=b.passenger_id JOIN flights f ON f.id=b.flight_id';
  const rows = req.user.role === 'admin'
    ? db.prepare(base + ' ORDER BY b.id DESC').all()
    : db.prepare(base + ' WHERE b.user_id=? ORDER BY b.id DESC').all(req.user.id);
  res.json(rows);
}));
app.get('/api/bookings/:id', authenticate, wrap((req, res) => res.json(ownBookingOr403(req))));

app.post('/api/bookings', authenticate, authorize('user', 'admin'), wrap((req, res) => {
  const { flight_id, full_name, email, passport_number, phone } = req.body || {};
  if (!flight_id || !full_name || !email || !passport_number) throw fail(400, 'Рейс, аты-жөні, email және құжат нөмірі міндетті');
  if (typeof full_name !== 'string' || full_name.trim().length < 2 || !isEmail(email) || typeof passport_number !== 'string' || passport_number.trim().length < 4) throw fail(400, 'Аты-жөні, email немесе құжат нөмірі қате');
  const f = getFlight(flight_id); if (!f) throw fail(404, 'Рейс табылмады');
  if (f.departure_date < new Date().toISOString().slice(0, 10)) throw fail(400, 'Өткен рейске брондау жасалмайды');
  if (f.seats < 1) throw fail(409, 'Бос орын қалмады');
  const existing = db.prepare('SELECT * FROM passengers WHERE passport_number=?').get(passport_number.trim());
  if (existing && existing.email !== email.trim()) throw fail(409, 'Құжат нөмірі басқа email-мен тіркелген');
  const code = 'SF-' + randomBytes(4).toString('hex').toUpperCase();
  db.exec('BEGIN IMMEDIATE');
  try {
    let passengerId = existing?.id;
    if (!passengerId) passengerId = Number(db.prepare('INSERT INTO passengers(full_name,email,passport_number,phone) VALUES(?,?,?,?)').run(full_name.trim(), email.trim(), passport_number.trim(), String(phone || '')).lastInsertRowid);
    if (db.prepare("SELECT id FROM bookings WHERE flight_id=? AND passenger_id=? AND status='Confirmed'").get(f.id, passengerId)) throw fail(409, 'Бұл жолаушы осы рейске брондау жасаған');
    const taken = new Set(db.prepare('SELECT seat_number FROM bookings WHERE flight_id=?').all(f.id).map(r => r.seat_number));
    let n = 1; while (taken.has('S' + n)) n++;
    const result = db.prepare('INSERT INTO bookings(booking_code,passenger_id,flight_id,user_id,seat_number,total_price) VALUES(?,?,?,?,?,?)').run(code, passengerId, f.id, req.user.id, 'S' + n, f.price);
    db.prepare('UPDATE flights SET seats=seats-1 WHERE id=? AND seats>0').run(f.id);
    db.exec('COMMIT');
    res.status(201).json(getBooking(Number(result.lastInsertRowid)));
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}));

app.put('/api/bookings/:id', authenticate, wrap((req, res) => {
  const b = ownBookingOr403(req);
  const { full_name, email, passport_number, phone } = req.body || {};
  if (typeof full_name !== 'string' || full_name.trim().length < 2 || !isEmail(email) || typeof passport_number !== 'string' || passport_number.trim().length < 4 || (phone !== undefined && typeof phone !== 'string'))
    throw fail(400, 'Аты-жөні, email немесе құжат нөмірі қате');
  const count = db.prepare('SELECT COUNT(*) AS n FROM bookings WHERE passenger_id=?').get(b.passenger_id).n;
  if (count > 1) throw fail(409, 'Бұл жолаушының бірнеше брондауы бар. Ортақ жолаушы деректерін өзгерту басқа брондауларға әсер етеді');
  if (db.prepare('SELECT id FROM passengers WHERE passport_number=? AND id<>?').get(passport_number.trim(), b.passenger_id)) throw fail(409, 'Бұл құжат нөмірі басқа жолаушыға тіркелген');
  db.prepare('UPDATE passengers SET full_name=?,email=?,passport_number=?,phone=? WHERE id=?').run(full_name.trim(), email.trim(), passport_number.trim(), phone === undefined ? '' : phone.trim(), b.passenger_id);
  res.json(getBooking(b.id));
}));

app.patch('/api/bookings/:id/cancel', authenticate, wrap((req, res) => {
  const b = ownBookingOr403(req);
  if (b.status === 'Cancelled') return res.json(b);
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare("UPDATE bookings SET status='Cancelled' WHERE id=?").run(b.id);
    db.prepare('UPDATE flights SET seats=seats+1 WHERE id=?').run(b.flight_id);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  res.json(getBooking(b.id));
}));

// Брондауды біржола жою — тек Admin
app.delete('/api/bookings/:id', authenticate, authorize('admin'), wrap((req, res) => {
  const b = getBooking(req.params.id); if (!b) throw fail(404, 'Брондау табылмады');
  db.exec('BEGIN IMMEDIATE');
  try { db.prepare('DELETE FROM bookings WHERE id=?').run(b.id); if (b.status === 'Confirmed') db.prepare('UPDATE flights SET seats=seats+1 WHERE id=?').run(b.flight_id); db.exec('COMMIT'); }
  catch (e) { db.exec('ROLLBACK'); throw e; }
  res.json({ message: 'Брондау жойылды', id: b.id });
}));

// ---------- Пайдаланушыларды басқару (тек Admin) ----------
app.get('/api/users', authenticate, authorize('admin'), wrap((req, res) => res.json(db.prepare('SELECT * FROM users ORDER BY id').all().map(publicUser))));
app.patch('/api/users/:id/role', authenticate, authorize('admin'), wrap((req, res) => {
  const { role } = req.body || {};
  if (!['admin', 'user'].includes(role)) throw fail(400, "Рөл 'admin' немесе 'user' болуы керек");
  const user = db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id);
  if (!user) throw fail(404, 'Пайдаланушы табылмады');
  if (user.id === req.user.id && role !== 'admin') throw fail(400, 'Өз admin рөліңізді алып тастай алмайсыз');
  db.prepare('UPDATE users SET role=? WHERE id=?').run(role, user.id);
  res.json(publicUser({ ...user, role }));
}));

// ---------- 500 қатесін тексеруге арналған демо маршрут (тек Admin) ----------
app.get('/api/admin/error-test', authenticate, authorize('admin'), () => { throw new Error('Демо: күтпеген сервер қатесі'); });

// ---------- Қателерді өңдеу ----------
app.use((req, res) => res.status(404).json({ error: 'Маршрут табылмады' }));
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON форматы қате' });
  const isConstraint = !err.status && err.code === 'ERR_SQLITE_ERROR' && /UNIQUE|constraint/i.test(err.message);
  const status = err.status || (isConstraint ? 409 : 500);
  console.error(err.message);
  const message = status === 500 ? 'Сервер қатесі' : isConstraint ? 'Мұндай жазба бұрын бар (қайталану): ' + err.message.replace(/^.*failed:\s*/, '') : err.message;
  res.status(status).json({ error: message });
});

const PORT = process.env.PORT || 3000;
if (require.main === module) app.listen(PORT, () => console.log(`✈ SkyFlight іске қосылды: http://localhost:${PORT}  ·  Swagger: http://localhost:${PORT}/api-docs`));
module.exports = app;
