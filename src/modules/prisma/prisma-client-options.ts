import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { resolve } from 'node:path';

export function createPrismaClientOptions(): ConstructorParameters<typeof PrismaClient>[0] {
  if (!process.env.DATABASE_URL) {
    process.loadEnvFile(resolve(process.cwd(), '.env'));
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }

  return {
    adapter: new PrismaPg({
      connectionString,
    }),
  };
}
