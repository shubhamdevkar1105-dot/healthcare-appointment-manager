const { registerSchema, loginSchema } = require('../src/validators/auth.validator');

describe('registerSchema', () => {
  it('accepts a valid patient registration payload', () => {
    const { error } = registerSchema.validate({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'SecurePass123',
    });
    expect(error).toBeUndefined();
  });

  it('rejects a password shorter than 8 characters', () => {
    const { error } = registerSchema.validate({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'short',
    });
    expect(error).toBeDefined();
  });

  it('rejects an invalid email', () => {
    const { error } = registerSchema.validate({
      name: 'Jane Doe',
      email: 'not-an-email',
      password: 'SecurePass123',
    });
    expect(error).toBeDefined();
  });

  it('rejects a missing required field', () => {
    const { error } = registerSchema.validate({ email: 'jane@example.com', password: 'SecurePass123' });
    expect(error).toBeDefined();
  });
});

describe('loginSchema', () => {
  it('accepts valid credentials', () => {
    const { error } = loginSchema.validate({ email: 'jane@example.com', password: 'anything' });
    expect(error).toBeUndefined();
  });

  it('rejects missing password', () => {
    const { error } = loginSchema.validate({ email: 'jane@example.com' });
    expect(error).toBeDefined();
  });
});
