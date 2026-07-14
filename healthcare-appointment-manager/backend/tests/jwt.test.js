process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://user:pass@localhost:5432/testdb';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret';

const { signAccessToken, verifyAccessToken, signRefreshToken, verifyRefreshToken } = require('../src/utils/jwt');

describe('JWT utilities', () => {
  it('round-trips an access token', () => {
    const token = signAccessToken({ sub: 'user-1', role: 'PATIENT' });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('user-1');
    expect(decoded.role).toBe('PATIENT');
  });

  it('round-trips a refresh token', () => {
    const token = signRefreshToken({ sub: 'user-2', role: 'DOCTOR' });
    const decoded = verifyRefreshToken(token);
    expect(decoded.sub).toBe('user-2');
  });

  it('throws when verifying an access token with the refresh verifier', () => {
    const token = signAccessToken({ sub: 'user-3', role: 'ADMIN' });
    expect(() => verifyRefreshToken(token)).toThrow();
  });

  it('throws on a malformed token', () => {
    expect(() => verifyAccessToken('not-a-real-token')).toThrow();
  });
});
