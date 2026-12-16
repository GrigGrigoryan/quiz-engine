import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { createQuizzes } from './seeds/create-quizzes.seed';
import { createSuperAdmin } from './seeds/create-super-admin.seed';

/** Fills an empty database with demo data on first boot. */
@Injectable()
export class DatabaseSeederService implements OnModuleInit {
  private readonly logger = new Logger(DatabaseSeederService.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async onModuleInit(): Promise<void> {
    if (process.env.NODE_ENV === 'test' || (await this.dataSource.getRepository(User).count())) {
      return;
    }
    this.logger.log('Empty database, seeding demo data');
    await createSuperAdmin(this.dataSource);
    await createQuizzes(this.dataSource);
  }
}
