const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  console.error('⚠️ Centralized Error Logged:', err);

  let statusCode = error.statusCode || 500;
  let message = error.message || 'Internal Server Error';

  if (err.name === 'CastError') {
    statusCode = 404;
    message = `Resource not found with id of ${err.value}`;
  }

  else if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    statusCode = 400;
    message = `Duplicate value entered for '${field}'. Please use another value.`;
  }

  else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map((val) => val.message).join(', ');
  }

  else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token. Please log in again.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired. Please log in again.';
  }

  const isApi = req.originalUrl && req.originalUrl.startsWith('/api/');
  if (!isApi && req.accepts('html')) {
    return res.status(statusCode).render('error', {
      user: req.user || null,
      statusCode,
      message: process.env.NODE_ENV === 'production' && statusCode === 500
        ? 'Something went wrong on the server. Please try again.'
        : message
    });
  }

  res.status(statusCode).json({
    success: false,
    message
  });
};

module.exports = errorHandler;
