const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '2h';

if (!process.env.JWT_SECRET) console.warn('⚠ JWT_SECRET орнатылмаған — тек жергілікті тексеруге арналған кілт қолданылады');

function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

// 401: токен жоқ немесе жарамсыз
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Токен берілмеген. Authorization: Bearer <token> қажет' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    const msg = e.name === 'TokenExpiredError' ? 'Токен мерзімі өтті' : 'Токен жарамсыз';
    return res.status(401).json({ error: msg });
  }
}

// 403: рөлі сәйкес келмейді (RBAC)
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Алдымен жүйеге кіріңіз' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Рұқсат жоқ: бұл әрекет тек ' + roles.join(', ') + ' рөліне рұқсат етілген' });
    next();
  };
}

module.exports = { signToken, authenticate, authorize };
