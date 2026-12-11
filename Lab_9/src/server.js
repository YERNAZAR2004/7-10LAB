require('dotenv').config();
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { state, save } = require('./store');
const { authenticate, authorize } = require('./middleware/auth');
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) throw new Error('JWT_SECRET кемінде 24 таңбадан тұруы керек');
const app = express();
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// POST /api/register — клиенттің role өрісіне сенбейміз: әдепкі рөл customer
app.post('/api/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (![name, email, password].every(v => typeof v === 'string' && v.trim()))
      return res.status(400).json({ message: 'name, email және password міндетті' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Email форматы қате' });
    if (password.length < 8) return res.status(422).json({ message: 'Пароль кемінде 8 таңбадан тұруы керек' });
    const normalizedEmail = email.toLowerCase().trim();
    if (state.users.some(u => u.email === normalizedEmail)) return res.status(409).json({ message: 'Бұл email тіркелген' });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = { id: Date.now().toString(), name: name.trim(), email: normalizedEmail, passwordHash, role: 'customer' };
    state.users.push(user); save();
    res.status(201).json({ message: 'Тіркелу сәтті аяқталды', user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) { next(err); }
});

// POST /api/login — bcrypt салыстыру және JWT шығару
app.post('/api/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ message: 'email және password міндетті' });
    const user = state.users.find(u => u.email === email.toLowerCase().trim());
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401).json({ message: 'Email немесе пароль қате' });
    const token = jwt.sign({ sub: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1h' });
    res.json({ message: 'Кіру сәтті', token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) { next(err); }
});

// Қоғамдық ресурс тізімі
app.get('/api/resources', (_req, res) => res.json(state.resources));

// Authentication Middleware: тек токені бар пайдаланушы
app.get('/api/profile', authenticate, (req, res) => {
  const user = state.users.find(u => u.id === req.user.sub);
  if (!user) return res.status(401).json({ message: 'Пайдаланушы табылмады' });
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
});

// Authorization Middleware: тек admin
app.post('/api/resources', authenticate, authorize('admin'), (req, res) => {
  const { title, description = '' } = req.body;
  if (typeof title !== 'string' || !title.trim()) return res.status(400).json({ message: 'title міндетті' });
  const resource = { id: String(state.nextResourceId++), title: title.trim(), description };
  state.resources.push(resource); save();
  res.status(201).json(resource);
});
app.put('/api/resources/:id', authenticate, authorize('admin'), (req, res) => {
  const resource = state.resources.find(r => r.id === req.params.id);
  if (!resource) return res.status(404).json({ message: 'Ресурс табылмады' });
  if (typeof req.body.title === 'string' && req.body.title.trim()) resource.title = req.body.title.trim();
  if (typeof req.body.description === 'string') resource.description = req.body.description;
  save(); res.json(resource);
});
app.delete('/api/resources/:id', authenticate, authorize('admin'), (req, res) => {
  const index = state.resources.findIndex(r => r.id === req.params.id);
  if (index === -1) return res.status(404).json({ message: 'Ресурс табылмады' });
  state.resources.splice(index, 1); save();
  res.status(200).json({ message: 'Ресурс жойылды' });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal Server Error' });
});
const port = process.env.PORT || 3009;
app.listen(port, () => console.log(`Lab 9 server: http://localhost:${port}`));
