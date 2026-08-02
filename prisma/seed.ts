import * as bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import { DEFAULT_ROLES } from '../src/common/constants/permissions';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding roles and permissions...');

  for (const roleDef of Object.values(DEFAULT_ROLES)) {
    const role = await prisma.role.upsert({
      where: { name: roleDef.name },
      update: { description: roleDef.description },
      create: {
        name: roleDef.name,
        description: roleDef.description,
      },
    });

    for (const perm of roleDef.permissions) {
      await prisma.permission.upsert({
        where: {
          roleId_action_resource: {
            roleId: role.id,
            action: perm.action,
            resource: perm.resource,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          action: perm.action,
          resource: perm.resource,
        },
      });
    }
    console.log(`  Role "${roleDef.name}" — ${roleDef.permissions.length} permissions`);
  }

  const adminRole = await prisma.role.findUnique({ where: { name: 'admin' } });
  if (!adminRole) {
    throw new Error('Admin role not found after seed');
  }

  const adminEmail = 'admin@example.com';
  const adminPassword = 'admin123';
  const hashed = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      password: hashed,
      name: 'Administrator',
      roleId: adminRole.id,
    },
  });

  console.log('\nSeed completed!');
  console.log(`  Admin: ${adminEmail} / ${adminPassword}`);
  console.log('  Roles: admin (full), editor (no delete), viewer (read-only)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
