import { config } from 'dotenv';

/**
 * Points the app at the test database from docker-compose.yml. The tests delete
 * all rows, so the database name is never taken from the DB_* variables.
 */
config({ quiet: true });
process.env.NODE_ENV = 'test';
process.env.DB_HOST = process.env.TEST_DB_HOST ?? 'localhost';
process.env.DB_PORT = process.env.TEST_DB_PORT ?? '5455';
process.env.DB_USER = process.env.TEST_DB_USER ?? 'postgres';
process.env.DB_PASSWORD = process.env.TEST_DB_PASSWORD ?? 'postgres';
process.env.DB_NAME = process.env.TEST_DB_NAME ?? 'quiz_engine_test';
process.env.JWT_SECRET ??= 'test-only-secret';
