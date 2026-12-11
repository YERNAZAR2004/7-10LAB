class AppError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code || ({400:'BAD_REQUEST',401:'UNAUTHORIZED',403:'FORBIDDEN',404:'NOT_FOUND',409:'CONFLICT',422:'UNPROCESSABLE_CONTENT',429:'TOO_MANY_REQUESTS',500:'INTERNAL_SERVER_ERROR',503:'SERVICE_UNAVAILABLE'}[status] || 'APP_ERROR');
    this.isOperational = true;
  }
}
module.exports = AppError;
