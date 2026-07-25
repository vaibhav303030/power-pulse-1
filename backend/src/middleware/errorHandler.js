// src/middleware/errorHandler.js
//
// Last-resort Express error handler. Anything that throws or rejects
// unexpectedly anywhere in the request pipeline lands here instead of
// crashing the process.

function errorHandler(err, _req, res, _next) {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Something went wrong.' });
}

module.exports = errorHandler;
