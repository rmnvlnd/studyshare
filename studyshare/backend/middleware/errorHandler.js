const logger = (action, details) => {
  const time = new Date().toISOString();
  console.log(`[${time}] [${action}]`, details);
};

const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${err.message}`);
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Internal Server Error'
  });
};

module.exports = { errorHandler, logger };
