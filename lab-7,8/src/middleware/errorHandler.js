const AppError = require('./AppError');

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Серверде белгісіз қате пайда болды.';
  let code = err.code;

  if (err.name === 'ValidationError' && err.errors) {
    status = 422; code = 'VALIDATION_FAILED';
    message = Object.values(err.errors).map(item => item.message).join(' ');
  } else if (err.name === 'CastError' || err.name === 'BSONError') {
    status = 400; code = 'INVALID_IDENTIFIER'; message = 'Жазба идентификаторының пішімі дұрыс емес.';
  } else if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    status = err.name === 'SequelizeUniqueConstraintError' ? 409 : 422;
    code = err.name === 'SequelizeUniqueConstraintError' ? 'DUPLICATE_RECORD' : 'VALIDATION_FAILED';
    message = err.errors?.map(item => item.message).join(' ') || 'Енгізілген деректер талаптарға сәйкес емес.';
  } else if (err.code === 'ER_DUP_ENTRY' || err.code === 11000) {
    status = 409; code = 'DUPLICATE_RECORD'; message = 'Мұндай дерек бұрыннан бар.';
  } else if (err.type === 'entity.parse.failed') {
    status = 400; code = 'INVALID_JSON'; message = 'JSON форматы дұрыс емес.';
  } else if (err.code === 'ECONNREFUSED' || err.name === 'SequelizeConnectionRefusedError' || err.name === 'MongooseServerSelectionError') {
    status = 503; code = 'DATABASE_UNAVAILABLE'; message = 'Деректер қоры уақытша қолжетімсіз. Сервер күйін тексеріңіз.';
  }

  const known = [400,401,403,404,409,422,429,500,503];
  if (!known.includes(status)) status = 500;
  if (status === 500) { code = 'INTERNAL_SERVER_ERROR'; message = 'Ішкі сервер қатесі. Кейінірек қайталап көріңіз.'; }
  code ||= 'REQUEST_ERROR';
  if (status >= 500) console.error(`[${status}] ${err.stack || err}`);
  res.status(status).json({ success:false, status, error:code, message, path:req.originalUrl, timestamp:new Date().toISOString() });
};
module.exports = errorHandler;
