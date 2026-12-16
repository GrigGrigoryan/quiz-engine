import { config } from 'dotenv';
import { DataSource } from 'typeorm';
import { dataSourceOptions } from '../../config/data-source-options';
import { createQuizzes } from './create-quizzes.seed';
import { createSuperAdmin } from './create-super-admin.seed';

config();

async function main(): Promise<void> {
  const dataSource = await new DataSource(dataSourceOptions()).initialize();
  try {
    await dataSource.runMigrations();
    await createSuperAdmin(dataSource);
    await createQuizzes(dataSource);
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error: unknown) => {
  console.error('Seeding failed:', error);
  process.exitCode = 1;
});
