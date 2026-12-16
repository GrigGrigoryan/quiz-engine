import { join } from 'path';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

const root = join(__dirname, '..');

/** Shared by the app, the TypeORM CLI and the seed script. */
export function dataSourceOptions(env: NodeJS.ProcessEnv = process.env): PostgresConnectionOptions {
  return {
    type: 'postgres',
    host: env.DB_HOST ?? 'localhost',
    port: Number(env.DB_PORT ?? 5432),
    username: env.DB_USER ?? 'postgres',
    password: env.DB_PASSWORD ?? 'postgres',
    database: env.DB_NAME ?? 'quiz_engine',
    entities: [join(root, '**/*.entity{.ts,.js}'), join(root, '**/*.view{.ts,.js}')],
    migrations: [join(root, 'database/migrations/*{.ts,.js}')],
    synchronize: false,
  };
}
