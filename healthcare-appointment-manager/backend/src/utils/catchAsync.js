/**
 * Wraps async route handlers so rejected promises are forwarded to
 * Express's error-handling middleware instead of crashing the process.
 */
function catchAsync(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = catchAsync;
