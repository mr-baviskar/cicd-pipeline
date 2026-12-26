'use strict';

/* eslint-disable no-console */
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

/**
 * Idempotent bootstrap: provisions the initial administrator account.
 *
 * Credentials are read from the environment so no secrets live in the
 * repository. The script is a no-op when the variables are unset, which keeps
 * `db:seed` safe to call in any environment. Run with: npm run db:seed
 */
async function main() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    console.log('SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set — skipping admin bootstrap.');
    return;
  }

  const name = process.env.SEED_ADMIN_NAME || 'Administrator';
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: { name, password: passwordHash, role: 'admin' },
    create: { email, name, password: passwordHash, role: 'admin' }
  });

  console.log(`Provisioned administrator ${user.email}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
