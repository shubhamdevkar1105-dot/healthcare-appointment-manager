const ApiError = require('../utils/ApiError');

/**
 * Wraps a Joi schema into Express middleware.
 * Usage: router.post('/x', validate(schema), controller)
 * `source` selects which part of the request to validate: 'body' | 'query' | 'params'
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const details = error.details.map((d) => d.message);
      return next(ApiError.badRequest('Validation failed', details));
    }

    req[source] = value;
    return next();
  };
}

module.exports = validate;
