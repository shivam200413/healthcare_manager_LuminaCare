const errorHandler = (err, req, res, next) => {
  console.error('[Error]', err.message || err);
  if (err.name === 'ValidationError') return res.status(400).json({ error: err.message });
  if (err.code === '23505') return res.status(409).json({ error: 'Duplicate entry — resource already exists' });
  if (err.code === '23503') return res.status(400).json({ error: 'Referenced resource does not exist' });
  const statusCode = err.statusCode || err.status || 500;
  const message = process.env.NODE_ENV === 'production' && statusCode === 500
    ? 'Internal server error'
    : err.message || 'Internal server error';
  res.status(statusCode).json({ error: message });
};

const notFound = (req, res) => {
  res.status(404).json({ error: `Route ${req.originalUrl} not found` });
};

module.exports = { errorHandler, notFound };
