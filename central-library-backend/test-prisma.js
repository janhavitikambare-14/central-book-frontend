
import 'dotenv/config';
import prisma from './src/db.js';

try {
  await prisma.$connect();

  console.log('================================');
  console.log(' PRISMA DATABASE CONNECTION OK');
  console.log('================================');

  const result = await prisma.$queryRaw`SELECT NOW() AS database_time`;

  console.log('Supabase Database Time:', result[0].database_time);
} catch (error) {
  console.error('Prisma Connection Failed:', error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
