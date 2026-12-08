export const errorHandler = (err, req, res, _next) => {
  console.error(`[Backend Error] ${req.method} ${req.originalUrl}:`, err);

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      messages,
      message: messages.join(', '),
    });
  }

  // Mongoose CastError (invalid ObjectId, invalid number, etc.)
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: 'Invalid Identifier',
      message: `Invalid value '${err.value}' for field '${err.path}'`,
    });
  }

  // Duplicate key error
  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      error: 'Conflict',
      message: 'A duplicate record with this key already exists',
    });
  }

  const status = err.status || 500;
  return res.status(status).json({
    success: false,
    error: err.name || 'InternalServerError',
    message: err.message || 'An unexpected error occurred on the server',
  });
};
