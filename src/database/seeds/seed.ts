import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { config } from 'dotenv';
import { createSuperAdmin } from './create-super-admin.seed';
import { createQuizzes } from './create-quizzes.seed';

config(); // Load environment variables

const configService = new ConfigService();

const AppDataSource = new DataSource({
  type: 'postgres',
  host: configService.get('DB_HOST'),
  port: parseInt(configService.get('DB_PORT') || '5432'),
  username: configService.get('DB_USER'),
  password: configService.get('DB_PASSWORD'),
  database: configService.get('DB_NAME'),
  entities: ['src/**/*.entity.ts'],
  synchronize: false,
});

async function runSeeds() {
  try {
    await AppDataSource.initialize();
    console.log('━'.repeat(60));
    console.log('🌱 Starting database seeding...');
    console.log('━'.repeat(60));
    console.log();

    // Create super admin first
    await createSuperAdmin(AppDataSource);
    console.log();

    // Create sample quizzes and questions
    await createQuizzes(AppDataSource);
    console.log();

    console.log('━'.repeat(60));
    console.log('✅ All seeds completed successfully!');
    console.log('━'.repeat(60));
  } catch (error) {
    console.error('❌ Error running seeds:', error);
    throw error;
  } finally {
    await AppDataSource.destroy();
  }
}

runSeeds();
