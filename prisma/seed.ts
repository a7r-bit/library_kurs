import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { seedDatabase } from './seed-data';
import { createPrismaClientOptions } from '../src/modules/prisma/prisma-client-options';

process.loadEnvFile(resolve(process.cwd(), '.env'));

async function main() {
  const prisma = new PrismaClient(createPrismaClientOptions());
  try {
    await seedDatabase(prisma);
    console.log('Database seeded successfully');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
