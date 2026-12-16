import { DataSource } from 'typeorm';

/**
 * Clean up all database tables in the correct order
 * Respects foreign key constraints by deleting child tables first
 */
export async function cleanupDatabase(dataSource: DataSource): Promise<void> {
  // Delete in reverse order of dependencies
  await dataSource.query('DELETE FROM answers');
  await dataSource.query('DELETE FROM quiz_attempts');
  await dataSource.query('DELETE FROM questions');
  await dataSource.query('DELETE FROM quizzes');
  await dataSource.query('DELETE FROM users');
}
