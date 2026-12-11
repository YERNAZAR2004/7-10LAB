const AppError = require('./AppError');
module.exports = (req, res, next) => next(new AppError(404, `API бағыты табылмады: ${req.method} ${req.originalUrl}`, 'ROUTE_NOT_FOUND'));
