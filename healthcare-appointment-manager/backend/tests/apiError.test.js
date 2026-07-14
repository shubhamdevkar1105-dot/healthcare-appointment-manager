const ApiError = require('../src/utils/ApiError');

describe('ApiError', () => {
  it('sets statusCode and message correctly for each factory method', () => {
    expect(ApiError.badRequest('bad').statusCode).toBe(400);
    expect(ApiError.unauthorized().statusCode).toBe(401);
    expect(ApiError.forbidden().statusCode).toBe(403);
    expect(ApiError.notFound().statusCode).toBe(404);
    expect(ApiError.conflict().statusCode).toBe(409);
    expect(ApiError.internal().statusCode).toBe(500);
  });

  it('marks all errors as operational', () => {
    const err = ApiError.badRequest('test');
    expect(err.isOperational).toBe(true);
  });

  it('carries optional details', () => {
    const err = ApiError.badRequest('Validation failed', ['field is required']);
    expect(err.details).toEqual(['field is required']);
  });

  it('is an instance of Error', () => {
    expect(ApiError.notFound()).toBeInstanceOf(Error);
  });
});
