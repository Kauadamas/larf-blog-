module.exports = {
  ...require('./errorHandler'),
  ...require('./auth'),
  loggingMiddleware: require('./logging')
};
