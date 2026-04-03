
function errorHandler(err, req, res, next) {
  if (process.env.NODE_ENV !== "test") {
    console.error(`[ERROR] ${err.message}`);
    if (!err.status) console.error(err.stack);
  }

  const status = err.status || 500;
  const message =
    status === 500
      ? "An unexpected error occurred. Please try again later."
      : err.message;

  res.status(status).json({ success: false, message });
}

module.exports = errorHandler;
