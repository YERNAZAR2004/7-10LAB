const AppError = require('./AppError');
const buckets = new Map();
module.exports = function rateLimit({ windowMs = 60_000, max = 100 } = {}) {
  return (req, res, next) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || now - bucket.start >= windowMs) bucket = { start:now, count:0 };
    bucket.count += 1; buckets.set(key, bucket);
    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, max - bucket.count));
    if (bucket.count > max) return next(new AppError(429, 'Сұраныс саны шектен асты. Бір минуттан кейін қайталап көріңіз.', 'RATE_LIMIT_EXCEEDED'));
    next();
  };
};
