import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { createSuperAdmin } from './seeds/create-super-admin.seed';
import { createQuizzes } from './seeds/create-quizzes.seed';

@Injectable()
export class DatabaseSeederService implements OnModuleInit {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async onModuleInit() {
    // Skip automatic seeding in test environment
    if (process.env.NODE_ENV === 'test') {
      return;
    }
    await this.seed();
  }

  private async runMigrations() {
    try {
      console.log('🔄 Running pending migrations...');

      const migrations = await this.dataSource.runMigrations({
        transaction: 'all',
      });

      if (migrations.length === 0) {
        console.log('✅ No pending migrations. Database is up to date.');
      } else {
        console.log(`✅ Successfully ran ${migrations.length} migration(s):`);
        migrations.forEach((migration) => {
          console.log(`   - ${migration.name}`);
        });
      }
      console.log();
    } catch (error) {
      console.error('❌ Error running migrations:', error.message);
      throw error;
    }
  }

  private async seed() {
    try {
      // Run migrations first (will skip if already run)
      await this.runMigrations();

      // Check if database is already seeded
      const userRepository = this.dataSource.getRepository('User');
      const quizRepository = this.dataSource.getRepository('Quiz');

      const userCount = await userRepository.count();
      const quizCount = await quizRepository.count();

      // If database already has data, skip seeding
      if (userCount > 0 || quizCount > 0) {
        console.log('✓ Database already seeded, skipping automatic seeding');
        return;
      }

      console.log('━'.repeat(60));
      console.log('🌱 Database is empty - Starting automatic seeding...');
      console.log('━'.repeat(60));
      console.log();

      // Create super admin first
      await createSuperAdmin(this.dataSource);
      console.log();

      // Create sample quizzes and questions
      await createQuizzes(this.dataSource);
      console.log();

      console.log('━'.repeat(60));
      console.log('✅ Automatic seeding completed successfully!');
      console.log('━'.repeat(60));
    } catch (error) {
      console.error('❌ Error during automatic seeding:', error);
      // Don't throw error - allow app to continue even if seeding fails
      console.error('⚠️  Application will continue without seed data');
    }
  }
}
