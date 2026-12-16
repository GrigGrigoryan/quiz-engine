import { Injectable } from '@nestjs/common';
import { TypeOrmOptionsFactory, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class DatabaseConfig implements TypeOrmOptionsFactory {
  constructor(private configService: ConfigService) {}

  createTypeOrmOptions(): TypeOrmModuleOptions {
    return {
      type: 'postgres',
      host: this.configService.get<string>('DB_HOST', 'localhost'),
      port: this.configService.get<number>('DB_PORT', 5432),
      username: this.configService.get<string>('DB_USER', 'postgres'),
      password: this.configService.get<string>('DB_PASSWORD', 'postgres'),
      database: this.configService.get<string>('DB_NAME', 'quiz_engine'),
      entities: [
        __dirname + '/../**/*.entity{.ts,.js}',
        __dirname + '/../**/*.view{.ts,.js}',
      ],
      migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
      migrationsRun: false, // We'll run migrations manually in DatabaseSeederService
      synchronize: false,
      logging: false,
    };
  }
}
