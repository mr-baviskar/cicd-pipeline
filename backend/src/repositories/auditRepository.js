'use strict';

const prisma = require('../db/prisma');

/**
 * Append-only security audit log. Authentication events (successful and failed
 * logins, lockouts, logouts) are recorded here to give operators a tamper-
 * evident trail of who did what, from where and when.
 *
 * The `userId` is stored as a plain column (not a foreign key) so an audit
 * record survives user deletion — deleting a user must not erase history.
 *
 * @param {{userId?: string|null, email?: string|null, action: string, success?: boolean, ip?: string|null, userAgent?: string|null}} entry
 */
async function record({ userId = null, email = null, action, success = true, ip = null, userAgent = null }) {
  return prisma.auditLog.create({
    data: { userId, email, action, success, ip, userAgent }
  });
}

module.exports = { record };
