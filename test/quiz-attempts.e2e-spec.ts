import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';

describe('Quiz Attempts (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let adminToken: string;
  let userToken: string;
  let quizId: string;
  let question1Id: string;
  let question2Id: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    dataSource = moduleFixture.get<DataSource>(DataSource);

    // Register admin and user
    const adminResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'admin@test.com',
        password: 'admin1234',
      });
    const adminId = adminResponse.body.user.id;

    // Promote to admin directly in database for testing
    await dataSource.query(
      "UPDATE users SET role = 'admin' WHERE id = $1",
      [adminId]
    );

    // Login as admin to get fresh token with admin role
    const adminLoginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'admin@test.com',
        password: 'admin1234',
      });
    adminToken = adminLoginResponse.body.access_token;

    const userResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'user@test.com',
        password: 'user1234',
      });
    userToken = userResponse.body.access_token;

    // Create quiz and questions
    const quizResponse = await request(app.getHttpServer())
      .post('/quizzes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Test Quiz',
        description: 'Test Description',
        timeLimit: 30,
        isActive: true,
        maxRetakes: 3,
      });
    quizId = quizResponse.body.id;

    const q1Response = await request(app.getHttpServer())
      .post(`/quizzes/${quizId}/questions`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        questionText: 'What is 2+2?',
        options: ['3', '4', '5', '6'],
        correctOptionIndex: 1,
      });
    question1Id = q1Response.body.id;

    const q2Response = await request(app.getHttpServer())
      .post(`/quizzes/${quizId}/questions`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        questionText: 'What is the capital of France?',
        options: ['London', 'Paris', 'Berlin', 'Madrid'],
        correctOptionIndex: 1,
      });
    question2Id = q2Response.body.id;
  });

  afterAll(async () => {
    await dataSource.query('DELETE FROM answers');
    await dataSource.query('DELETE FROM quiz_attempts');
    await dataSource.query('DELETE FROM questions');
    await dataSource.query('DELETE FROM quizzes');
    await dataSource.query('DELETE FROM users');
    await app.close();
  });

  afterEach(async () => {
    await dataSource.query('DELETE FROM answers');
    await dataSource.query('DELETE FROM quiz_attempts');
  });

  describe('/quiz-attempts/start/:quizId (POST) - Start Quiz', () => {
    it('should start a quiz attempt successfully', () => {
      return request(app.getHttpServer())
        .post(`/quiz-attempts/start/${quizId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('attemptId');
          expect(res.body).toHaveProperty('message');
          expect(res.body.message).toBe('Quiz attempt started successfully');
        });
    });

    it('should return 400 if user already has in-progress attempt', async () => {
      await request(app.getHttpServer())
        .post(`/quiz-attempts/start/${quizId}`)
        .set('Authorization', `Bearer ${userToken}`);

      return request(app.getHttpServer())
        .post(`/quiz-attempts/start/${quizId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('already have an in-progress attempt');
        });
    });

    it('should return 400 for inactive quiz', async () => {
      // Create inactive quiz
      const inactiveQuizResponse = await request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Inactive Quiz',
          description: 'Test Description',
          timeLimit: 30,
          isActive: false,
          maxRetakes: 3,
        });

      return request(app.getHttpServer())
        .post(`/quiz-attempts/start/${inactiveQuizResponse.body.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('not active');
        });
    });

    it('should return 404 for non-existent quiz', () => {
      return request(app.getHttpServer())
        .post('/quiz-attempts/start/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(404);
    });

    it('should enforce retake limit', async () => {
      // Create quiz with retake limit of 1
      const limitedQuizResponse = await request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Limited Quiz',
          description: 'Test Description',
          timeLimit: 30,
          isActive: true,
          maxRetakes: 1,
        });
      const limitedQuizId = limitedQuizResponse.body.id;

      // Add questions
      await request(app.getHttpServer())
        .post(`/quizzes/${limitedQuizId}/questions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          questionText: 'Test?',
          options: ['A', 'B'],
          correctOptionIndex: 0,
        });

      // Start and complete first attempt
      const attempt1 = await request(app.getHttpServer())
        .post(`/quiz-attempts/start/${limitedQuizId}`)
        .set('Authorization', `Bearer ${userToken}`);

      await request(app.getHttpServer())
        .post(`/quiz-attempts/${attempt1.body.attemptId}/submit`)
        .set('Authorization', `Bearer ${userToken}`);

      // Try to start second attempt - should fail
      return request(app.getHttpServer())
        .post(`/quiz-attempts/start/${limitedQuizId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('Maximum retake limit');
        });
    });
  });

  describe('/quiz-attempts/:attemptId/answers (POST) - Submit Answer', () => {
    let attemptId: string;

    beforeEach(async () => {
      const startResponse = await request(app.getHttpServer())
        .post(`/quiz-attempts/start/${quizId}`)
        .set('Authorization', `Bearer ${userToken}`);
      attemptId = startResponse.body.attemptId;
    });

    it('should submit answer successfully', () => {
      return request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          questionId: question1Id,
          selectedOptionIndex: 1,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.message).toBe('Answer submitted successfully');
        });
    });

    it('should return 400 for duplicate answer submission', async () => {
      await request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          questionId: question1Id,
          selectedOptionIndex: 1,
        });

      return request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          questionId: question1Id,
          selectedOptionIndex: 2,
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('already submitted');
        });
    });

    it('should return 400 for invalid selectedOptionIndex', () => {
      return request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          questionId: question1Id,
          selectedOptionIndex: 99,
        })
        .expect(400);
    });

    it('should return 400 for question from different quiz', async () => {
      // Create another quiz with question
      const otherQuizResponse = await request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Other Quiz',
          description: 'Test Description',
          timeLimit: 30,
          isActive: true,
          maxRetakes: 3,
        });

      const otherQuestionResponse = await request(app.getHttpServer())
        .post(`/quizzes/${otherQuizResponse.body.id}/questions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          questionText: 'Other?',
          options: ['A', 'B'],
          correctOptionIndex: 0,
        });

      return request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          questionId: otherQuestionResponse.body.id,
          selectedOptionIndex: 0,
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('does not belong to this quiz');
        });
    });

    it('should return 403 when trying to submit answer for another users attempt', async () => {
      // Create another user
      const anotherUserResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'another@test.com',
          password: 'pass1234',
        });

      return request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${anotherUserResponse.body.access_token}`)
        .send({
          questionId: question1Id,
          selectedOptionIndex: 1,
        })
        .expect(403);
    });
  });

  describe('/quiz-attempts/:attemptId/submit (POST) - Submit Quiz', () => {
    let attemptId: string;

    beforeEach(async () => {
      const startResponse = await request(app.getHttpServer())
        .post(`/quiz-attempts/start/${quizId}`)
        .set('Authorization', `Bearer ${userToken}`);
      attemptId = startResponse.body.attemptId;
    });

    it('should submit quiz and calculate score correctly', async () => {
      // Submit correct answers
      await request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          questionId: question1Id,
          selectedOptionIndex: 1, // Correct
        });

      await request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          questionId: question2Id,
          selectedOptionIndex: 1, // Correct
        });

      return request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/submit`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(201)
        .expect((res) => {
          expect(res.body.status).toBe('completed');
          expect(res.body.score).toBe(100);
          expect(res.body).toHaveProperty('completedAt');
          expect(res.body.answers).toHaveLength(2);
          expect(res.body.answers.every((a: any) => a.isCorrect)).toBe(true);
        });
    });

    it('should calculate partial score correctly', async () => {
      // One correct, one incorrect
      await request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          questionId: question1Id,
          selectedOptionIndex: 1, // Correct
        });

      await request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          questionId: question2Id,
          selectedOptionIndex: 0, // Incorrect
        });

      return request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/submit`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(201)
        .expect((res) => {
          expect(res.body.score).toBe(50);
        });
    });

    it('should return 400 if quiz already submitted', async () => {
      await request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/submit`)
        .set('Authorization', `Bearer ${userToken}`);

      return request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/submit`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain('not in progress');
        });
    });
  });

  describe('/quiz-attempts/:attemptId/result (GET) - Get Result', () => {
    let attemptId: string;

    beforeEach(async () => {
      const startResponse = await request(app.getHttpServer())
        .post(`/quiz-attempts/start/${quizId}`)
        .set('Authorization', `Bearer ${userToken}`);
      attemptId = startResponse.body.attemptId;

      // Submit answers and complete quiz
      await request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/answers`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          questionId: question1Id,
          selectedOptionIndex: 1,
        });

      await request(app.getHttpServer())
        .post(`/quiz-attempts/${attemptId}/submit`)
        .set('Authorization', `Bearer ${userToken}`);
    });

    it('should get quiz result', () => {
      return request(app.getHttpServer())
        .get(`/quiz-attempts/${attemptId}/result`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('attemptId');
          expect(res.body).toHaveProperty('score');
          expect(res.body).toHaveProperty('status');
          expect(res.body).toHaveProperty('answers');
          expect(res.body.status).toBe('completed');
        });
    });

    it('should return 404 for non-existent attempt', () => {
      return request(app.getHttpServer())
        .get('/quiz-attempts/00000000-0000-0000-0000-000000000000/result')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(404);
    });

    it('should return 403 when trying to get another users result', async () => {
      const anotherUserResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'third@test.com',
          password: 'pass1234',
        });

      return request(app.getHttpServer())
        .get(`/quiz-attempts/${attemptId}/result`)
        .set('Authorization', `Bearer ${anotherUserResponse.body.access_token}`)
        .expect(403);
    });
  });

  describe('/quiz-attempts/history (GET) - Get History', () => {
    beforeEach(async () => {
      // Create and complete multiple attempts
      for (let i = 0; i < 2; i++) {
        const startResponse = await request(app.getHttpServer())
          .post(`/quiz-attempts/start/${quizId}`)
          .set('Authorization', `Bearer ${userToken}`);

        await request(app.getHttpServer())
          .post(`/quiz-attempts/${startResponse.body.attemptId}/submit`)
          .set('Authorization', `Bearer ${userToken}`);
      }
    });

    it('should get user quiz history', () => {
      return request(app.getHttpServer())
        .get('/quiz-attempts/history')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThan(0);
          expect(res.body[0]).toHaveProperty('attemptId');
          expect(res.body[0]).toHaveProperty('quizTitle');
          expect(res.body[0]).toHaveProperty('score');
          expect(res.body[0]).toHaveProperty('status');
        });
    });

    it('should filter history by quizId', () => {
      return request(app.getHttpServer())
        .get(`/quiz-attempts/history?quizId=${quizId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.every((attempt: any) => attempt.quizId === quizId)).toBe(true);
        });
    });

    it('should return empty array for user with no attempts', async () => {
      const newUserResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'newuser@test.com',
          password: 'pass1234',
        });

      return request(app.getHttpServer())
        .get('/quiz-attempts/history')
        .set('Authorization', `Bearer ${newUserResponse.body.access_token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toEqual([]);
        });
    });
  });

  describe('Concurrency Tests', () => {
    it('should prevent concurrent retake limit bypass', async () => {
      // Create quiz with retake limit
      const limitedQuizResponse = await request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Concurrent Test Quiz',
          description: 'Test Description',
          timeLimit: 30,
          isActive: true,
          maxRetakes: 2,
        });
      const limitedQuizId = limitedQuizResponse.body.id;

      await request(app.getHttpServer())
        .post(`/quizzes/${limitedQuizId}/questions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          questionText: 'Test?',
          options: ['A', 'B'],
          correctOptionIndex: 0,
        });

      // Complete first attempt
      const attempt1 = await request(app.getHttpServer())
        .post(`/quiz-attempts/start/${limitedQuizId}`)
        .set('Authorization', `Bearer ${userToken}`);
      await request(app.getHttpServer())
        .post(`/quiz-attempts/${attempt1.body.attemptId}/submit`)
        .set('Authorization', `Bearer ${userToken}`);

      // Complete second attempt
      const attempt2 = await request(app.getHttpServer())
        .post(`/quiz-attempts/start/${limitedQuizId}`)
        .set('Authorization', `Bearer ${userToken}`);
      await request(app.getHttpServer())
        .post(`/quiz-attempts/${attempt2.body.attemptId}/submit`)
        .set('Authorization', `Bearer ${userToken}`);

      // Try concurrent third attempts - both should fail
      const results = await Promise.allSettled([
        request(app.getHttpServer())
          .post(`/quiz-attempts/start/${limitedQuizId}`)
          .set('Authorization', `Bearer ${userToken}`),
        request(app.getHttpServer())
          .post(`/quiz-attempts/start/${limitedQuizId}`)
          .set('Authorization', `Bearer ${userToken}`),
      ]);

      const failedCount = results.filter(r =>
        r.status === 'fulfilled' && (r.value as any).status === 400
      ).length;

      expect(failedCount).toBe(2); // Both should fail
    });
  });
});
