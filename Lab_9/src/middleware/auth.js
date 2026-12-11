const jwt = require('jsonwebtoken');
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ message: 'Bearer token қажет' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (_err) {
    return res.status(401).json({ message: 'JWT токені жарамсыз немесе мерзімі өткен' });
  }
}
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Алдымен жүйеге кіріңіз' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ message: 'Бұл әрекетке рұқсат жоқ' });
    next();
  };
}
module.exports = { authenticate, authorize };
