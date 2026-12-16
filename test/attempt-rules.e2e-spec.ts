import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { cleanupDatabase } from './helpers/test-cleanup.helper';

describe('Attempt rules (e2e)', () => {
  let app: INestApplication;
  let db: DataSource;
  let admin: string;
  let player: string;

  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  async function register(email: string): Promise<{ id: string; token: string }> {
    const res = await http().post('/auth/register').send({ email, password: 'secret123' });
    return { id: res.body.user.id, token: res.body.access_token };
  }

  async function createQuiz(overrides: object = {}) {
    const quiz = await http()
      .post('/quizzes')
      .set(auth(admin))
      .send({ title: 'Rules quiz', description: 'Quiz used by rule tests', ...overrides })
      .expect(201);
    const question = await http()
      .post(`/quizzes/${quiz.body.id}/questions`)
      .set(auth(admin))
      .send({ questionText: '2+2?', options: ['3', '4'], correctOptionIndex: 1 })
      .expect(201);
    return { quizId: quiz.body.id as string, questionId: question.body.id as string };
  }

  const start = (quizId: string) => http().post(`/quiz-attempts/start/${quizId}`).set(auth(player));

  const answer = (attemptId: string, questionId: string) =>
    http()
      .post(`/quiz-attempts/${attemptId}/answers`)
      .set(auth(player))
      .send({ questionId, selectedOptionIndex: 1 });

  const submit = (attemptId: string) =>
    http().post(`/quiz-attempts/${attemptId}/submit`).set(auth(player));

  // Moves the start time into the past instead of waiting out the time limit.
  const backdate = (attemptId: string) =>
    db.query(
      `UPDATE quiz_attempts SET started_at = started_at - interval '2 hours' WHERE id = $1`,
      [attemptId],
    );

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
    db = module.get(DataSource);
    await cleanupDatabase(db);

    const adminUser = await register('rules-admin@example.com');
    await db.query(`UPDATE users SET role = 'admin' WHERE id = $1`, [adminUser.id]);
    const login = await http()
      .post('/auth/login')
      .send({ email: 'rules-admin@example.com', password: 'secret123' });
    admin = login.body.access_token;
    player = (await register('rules-player@example.com')).token;
  });

  afterAll(async () => {
    await cleanupDatabase(db);
    await app.close();
  });

  it('does not reveal correct answers while the attempt is open', async () => {
    const { quizId, questionId } = await createQuiz();
    const { body } = await start(quizId).expect(201);
    await answer(body.attemptId, questionId).expect(201);

    const open = await http().get(`/quiz-attempts/${body.attemptId}/result`).set(auth(player));
    expect(open.body.answers[0]).not.toHaveProperty('correctOptionIndex');
    expect(open.body.answers[0]).not.toHaveProperty('isCorrect');

    const done = await submit(body.attemptId).expect(201);
    expect(done.body.answers[0]).toMatchObject({ correctOptionIndex: 1, isCorrect: true });
  });

  it('marks a late submission as expired, keeping answers given in time', async () => {
    const { quizId, questionId } = await createQuiz({ timeLimit: 10 });
    const { body } = await start(quizId).expect(201);
    await answer(body.attemptId, questionId).expect(201);
    await backdate(body.attemptId);

    const result = await submit(body.attemptId).expect(201);
    expect(result.body).toMatchObject({ status: 'expired', score: 100 });
  });

  it('rejects a late answer and closes the attempt', async () => {
    const { quizId, questionId } = await createQuiz({ timeLimit: 10 });
    const { body } = await start(quizId).expect(201);
    await backdate(body.attemptId);

    await answer(body.attemptId, questionId).expect(400);
    const rows = await db.query(`SELECT status FROM quiz_attempts WHERE id = $1`, [body.attemptId]);
    expect(rows[0].status).toBe('expired');
  });

  it('counts expired attempts against the attempt limit', async () => {
    const { quizId } = await createQuiz({ timeLimit: 10, maxAttempts: 1 });
    const { body } = await start(quizId).expect(201);
    await backdate(body.attemptId);
    await http().get(`/quiz-attempts/${body.attemptId}/result`).set(auth(player)).expect(200);

    await start(quizId).expect(400);
  });

  it('lets a new attempt replace an overdue one that was never submitted', async () => {
    const { quizId } = await createQuiz({ timeLimit: 10 });
    const { body } = await start(quizId).expect(201);
    await backdate(body.attemptId);

    await start(quizId).expect(201);
  });

  it('opens only one attempt when start requests race', async () => {
    const { quizId } = await createQuiz();
    const responses = await Promise.all(Array.from({ length: 8 }, () => start(quizId)));

    expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
    expect(responses.filter((r) => r.status >= 500)).toHaveLength(0);
  });

  it('rejects an out-of-range answer index on edit', async () => {
    const { quizId, questionId } = await createQuiz();
    await http()
      .patch(`/quizzes/${quizId}/questions/${questionId}`)
      .set(auth(admin))
      .send({ correctOptionIndex: 9 })
      .expect(400);
  });

  it('does not edit or delete a question through another quiz', async () => {
    const first = await createQuiz();
    const second = await createQuiz();
    const url = `/quizzes/${second.quizId}/questions/${first.questionId}`;

    await http().patch(url).set(auth(admin)).send({ questionText: 'changed' }).expect(404);
    await http().delete(url).set(auth(admin)).expect(404);
  });
});
