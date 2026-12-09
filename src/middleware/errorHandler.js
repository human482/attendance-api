export class AppError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (msg, details) => new AppError(400, msg, details);
export const unauthorized = (msg = 'Требуется авторизация') => new AppError(401, msg);
export const forbidden = (msg = 'Недостаточно прав') => new AppError(403, msg);
export const notFound = (msg = 'Ресурс не найден') => new AppError(404, msg);
export const conflict = (msg) => new AppError(409, msg);

export function notFoundHandler(req, _res, next) {
  next(new AppError(404, `Маршрут ${req.method} ${req.originalUrl} не найден`));
}

export function errorHandler(err, _req, res, _next) {
  // Некорректный JSON в теле запроса (express.json)
  if (err.type === 'entity.parse.failed') {
    return res
      .status(400)
      .json({ error: { status: 400, message: 'Некорректный JSON в теле запроса' } });
  }
  // Известные ошибки Prisma
  if (err.code === 'P2002') {
    return res.status(409).json({
      error: { status: 409, message: 'Запись с такими уникальными данными уже существует' },
    });
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ error: { status: 404, message: 'Запись не найдена' } });
  }
  if (err.code === 'P2003') {
    return res.status(409).json({
      error: {
        status: 409,
        message: 'Нарушение связи: связанная запись не существует или используется',
      },
    });
  }
  if (err instanceof AppError) {
    const body = { status: err.status, message: err.message };
    if (err.details) body.details = err.details;
    return res.status(err.status).json({ error: body });
  }
  console.error(err);
  res.status(500).json({ error: { status: 500, message: 'Внутренняя ошибка сервера' } });
}
