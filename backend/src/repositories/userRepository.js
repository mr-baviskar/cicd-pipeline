'use strict';

const prisma = require('../db/prisma');

/**
 * Data-access layer for users. Keeping Prisma calls in one place makes the
 * services testable (they can be given a fake repository) and keeps SQL/ORM
 * concerns out of the HTTP layer.
 *
 * @param {{email: string, name: string, password: string, role?: string}} data
 */
async function create(data) {
  return prisma.user.create({ data });
}

/**
 * @param {string} email
 */
async function findByEmail(email) {
  return prisma.user.findUnique({ where: { email } });
}

/**
 * @param {string} id
 */
async function findById(id) {
  return prisma.user.findUnique({ where: { id } });
}

/**
 * Persist the failed-login state after a wrong password. Used by the
 * account-lockout policy in the auth service.
 *
 * @param {string} id
 * @param {{failedLoginAttempts: number, lockedUntil: Date|null}} data
 */
async function updateLoginFailure(id, { failedLoginAttempts, lockedUntil }) {
  return prisma.user.update({
    where: { id },
    data: { failedLoginAttempts, lockedUntil }
  });
}

/**
 * Clear the failed-login counters and stamp the last successful login.
 *
 * @param {string} id
 */
async function recordLoginSuccess(id) {
  return prisma.user.update({
    where: { id },
    data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() }
  });
}

module.exports = { create, findByEmail, findById, updateLoginFailure, recordLoginSuccess };
