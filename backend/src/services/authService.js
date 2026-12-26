'use strict';

const userRepository = require('../repositories/userRepository');
const auditRepository = require('../repositories/auditRepository');
const { hashPassword, verifyPassword } = require('../utils/password');
const { signAccessToken, signRefreshToken, verifyToken } = require('../utils/tokens');
const { ConflictError, UnauthorizedError, NotFoundError, LockedError } = require('../utils/errors');
const config = require('../config');
const logger = require('../logger');

/**
 * Best-effort security audit. A failure to write the audit row must never
 * block authentication, so the error is logged and swallowed.
 *
 * @param {object} entry
 */
async function audit(entry) {
  try {
    await auditRepository.record(entry);
  } catch (err) {
    logger.warn({ err, action: entry.action }, 'Failed to write audit log');
  }
}

/**
 * Strip the password hash (and any internal fields) before returning a user.
 *
 * @param {object} user
 */
function toPublicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt
  };
}

/**
 * Issue an access + refresh token pair for a user.
 *
 * @param {object} user
 */
function buildAuthResponse(user) {
  return {
    user: toPublicUser(user),
    accessToken: signAccessToken({ sub: user.id, email: user.email }),
    refreshToken: signRefreshToken({ sub: user.id }),
    tokenType: 'Bearer',
    expiresIn: config.jwt.expiresIn
  };
}

/**
 * Register a new user.
 *
 * @param {{email: string, name: string, password: string}} input
 */
async function register({ email, name, password }) {
  const existing = await userRepository.findByEmail(email);
  if (existing) {
    throw new ConflictError('An account with this email already exists');
  }
  const hashed = await hashPassword(password);
  const user = await userRepository.create({ email, name, password: hashed, role: 'user' });
  return buildAuthResponse(user);
}

/**
 * Authenticate an existing user. Applies an account-lockout policy: after
 * `AUTH_MAX_FAILED_ATTEMPTS` consecutive wrong passwords the account is
 * locked for `AUTH_LOCKOUT_MINUTES`, and every attempt is audited.
 *
 * @param {{email: string, password: string}} input
 * @param {{ip?: string|null, userAgent?: string|null}} [context]
 */
async function login({ email, password }, context = {}) {
  const user = await userRepository.findByEmail(email);
  // Use the same error for "unknown user" and "wrong password" to avoid
  // leaking which emails are registered.
  if (!user) {
    await audit({ email, action: 'login', success: false, ...context });
    throw new UnauthorizedError('Invalid email or password');
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    await audit({ userId: user.id, email, action: 'login', success: false, ...context });
    throw new LockedError('Account locked after too many failed login attempts. Try again later.');
  }

  const valid = await verifyPassword(password, user.password);
  if (!valid) {
    const attempts = (user.failedLoginAttempts || 0) + 1;
    const nextState =
      attempts >= config.auth.maxFailedAttempts
        ? { failedLoginAttempts: 0, lockedUntil: new Date(Date.now() + config.auth.lockoutMs) }
        : { failedLoginAttempts: attempts, lockedUntil: null };
    await userRepository.updateLoginFailure(user.id, nextState);
    await audit({ userId: user.id, email, action: 'login', success: false, ...context });
    throw new UnauthorizedError('Invalid email or password');
  }

  await userRepository.recordLoginSuccess(user.id);
  await audit({ userId: user.id, email, action: 'login', success: true, ...context });
  return buildAuthResponse(user);
}

/**
 * Log out. Tokens are stateless JWTs, so the client discards them; this
 * endpoint records the event in the audit log (and is the hook where a
 * token-revocation store would plug in).
 *
 * @param {{id: string, email: string}} user
 * @param {{ip?: string|null, userAgent?: string|null}} [context]
 */
async function logout(user, context = {}) {
  await audit({ userId: user.id, email: user.email, action: 'logout', success: true, ...context });
}

/**
 * Exchange a refresh token for a new token pair.
 *
 * @param {string} refreshToken
 */
async function refresh(refreshToken) {
  const decoded = verifyToken(refreshToken, 'refresh');
  const user = await userRepository.findById(decoded.sub);
  if (!user) {
    throw new UnauthorizedError('User no longer exists');
  }
  return buildAuthResponse(user);
}

/**
 * Return the profile for the authenticated user id.
 *
 * @param {string} userId
 */
async function me(userId) {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new NotFoundError('User not found');
  }
  return toPublicUser(user);
}

module.exports = { register, login, logout, refresh, me, toPublicUser };
