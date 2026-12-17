export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export const notFound = (_req, _res, next) => next(new HttpError(404, 'Halaman API tidak ditemukan.'));

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err.type === 'entity.parse.failed') err = new HttpError(400, 'Format JSON tidak valid.');
  if (err.type === 'entity.too.large') err = new HttpError(413, 'Data terlalu besar.');
  if (!(err instanceof HttpError)) {
    console.error(err);
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
  res.status(err.status).json(err.fields ? { error: err.message, fields: err.fields } : { error: err.message });
}
