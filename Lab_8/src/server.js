require('dotenv').config();
const express = require('express');
const { body, param, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const app = express();
app.use(express.json());

class AppError extends Error {
  constructor(status, message, code) { super(message); this.status = status; this.code = code; }
}
const products = [];
let nextId = 1;

// Rate limit -> 429
app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 100, standardHeaders: true, legacyHeaders: false,
  handler: (_req, _res, next) => next(new AppError(429, 'Сұраныс саны шектен асты', 'TOO_MANY_REQUESTS'))
}));

// Model-level validation: объект дерекқорға сақталмай тұрып тексеріледі
function validateProductModel(data) {
  const errors = [];
  if (typeof data.name !== 'string' || !data.name.trim()) errors.push('name міндетті және бос болмауы керек');
  if (data.name && data.name.trim().length > 100) errors.push('name 100 таңбадан аспауы керек');
  if (typeof data.price !== 'number' || !Number.isFinite(data.price) || data.price < 0) errors.push('price 0 немесе одан жоғары сан болуы керек');
  if (errors.length) throw new AppError(422, 'Модель валидациясынан өтпеді', 'VALIDATION_FAILED', errors);
}
function checkErrors(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return next(new AppError(400, 'Сұраныс деректері қате', 'BAD_REQUEST', errors.array()));
  next();
}
const createRules = [
  body('name').isString().trim().notEmpty().withMessage('name бос болмауы керек').isLength({ max: 100 }),
  body('price').isFloat({ min: 0 }).withMessage('price теріс емес сан болуы керек'),
  body('category').optional().isString().trim().isLength({ max: 60 })
];
const idRule = [param('id').isInt({ min: 1 }).withMessage('id бүтін оң сан болуы керек')];

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/api/products', (_req, res) => res.json(products));
app.get('/api/products/:id', idRule, checkErrors, (req, res, next) => {
  const item = products.find(p => p.id === Number(req.params.id));
  if (!item) return next(new AppError(404, 'Өнім табылмады', 'NOT_FOUND'));
  res.json(item);
});
app.post('/api/products', createRules, checkErrors, (req, res, next) => {
  try {
    const data = { name: req.body.name.trim(), price: Number(req.body.price), category: req.body.category || 'General' };
    validateProductModel(data);
    if (products.some(p => p.name.toLowerCase() === data.name.toLowerCase())) throw new AppError(409, 'Мұндай өнім бар', 'CONFLICT');
    const item = { id: nextId++, ...data };
    products.push(item);
    res.status(201).json(item);
  } catch (e) { next(e); }
});
app.put('/api/products/:id', idRule, ...createRules, checkErrors, (req, res, next) => {
  try {
    const item = products.find(p => p.id === Number(req.params.id));
    if (!item) throw new AppError(404, 'Өнім табылмады', 'NOT_FOUND');
    const data = { name: req.body.name.trim(), price: Number(req.body.price), category: req.body.category || 'General' };
    validateProductModel(data);
    if (products.some(p => p.id !== item.id && p.name.toLowerCase() === data.name.toLowerCase())) throw new AppError(409, 'Мұндай өнім бар', 'CONFLICT');
    Object.assign(item, data);
    res.json(item);
  } catch (e) { next(e); }
});
app.delete('/api/products/:id', idRule, checkErrors, (req, res, next) => {
  const index = products.findIndex(p => p.id === Number(req.params.id));
  if (index < 0) return next(new AppError(404, 'Өнім табылмады', 'NOT_FOUND'));
  products.splice(index, 1);
  res.status(200).json({ message: 'Өнім жойылды' });
});

// Оқу мақсатындағы бизнес-қателер демонстрациясы
app.get('/api/demo-error/:code', (req, _res, next) => {
  const code = Number(req.params.code);
  const messages = {
    400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found',
    409: 'Conflict', 422: 'Unprocessable Content', 429: 'Too Many Requests',
    500: 'Internal Server Error', 503: 'Service Unavailable'
  };
  if (!messages[code]) return next(new AppError(400, 'Бұл код тізімде жоқ', 'BAD_REQUEST'));
  next(new AppError(code, messages[code], messages[code].toUpperCase().replaceAll(' ', '_')));
});

// Соңғы error middleware барлық қатені бір JSON құрылымына келтіреді
app.use((err, _req, res, _next) => {
  const status = Number.isInteger(err.status) ? err.status : 500;
  const payload = { success: false, status, code: err.code || 'INTERNAL_SERVER_ERROR', message: err.message || 'Ішкі сервер қатесі' };
  if (err.details) payload.details = err.details;
  if (status === 500) console.error(err);
  res.status(status).json(payload);
});

const port = process.env.PORT || 3008;
app.listen(port, () => console.log(`Lab 8 server: http://localhost:${port}`));
