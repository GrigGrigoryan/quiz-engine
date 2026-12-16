import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';

describe('Quizzes & Questions (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let adminToken: string;
  let userToken: string;
  let adminId: string;
  let userId: string;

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
        email: 'admin@example.com',
        password: 'adminpass123',
      });
    adminId = adminResponse.body.user.id;

    // Promote to admin directly in database for testing
    await dataSource.query(
      "UPDATE users SET role = 'admin' WHERE id = $1",
      [adminId]
    );

    // Login as admin to get fresh token with admin role
    const adminLoginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'admin@example.com',
        password: 'adminpass123',
      });
    adminToken = adminLoginResponse.body.access_token;

    const userResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'user@example.com',
        password: 'userpass123',
      });
    userToken = userResponse.body.access_token;
    userId = userResponse.body.user.id;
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
    await dataSource.query('DELETE FROM questions');
    await dataSource.query('DELETE FROM quizzes');
  });

  describe('/quizzes (POST) - Create Quiz', () => {
    it('should create quiz as admin', () => {
      return request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Test Quiz',
          description: 'Test Description',
          timeLimit: 30,
          isActive: true,
          maxRetakes: 3,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.title).toBe('Test Quiz');
          expect(res.body.maxRetakes).toBe(3);
        });
    });

    it('should create quiz with unlimited retakes', () => {
      return request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Unlimited Quiz',
          description: 'No time limit',
          timeLimit: null,
          isActive: true,
          maxRetakes: -1,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.maxRetakes).toBe(-1);
          expect(res.body.timeLimit).toBeNull();
        });
    });

    it('should return 403 when user tries to create quiz', () => {
      return request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: 'User Quiz',
          description: 'Test Description',
          timeLimit: 30,
          isActive: true,
          maxRetakes: 3,
        })
        .expect(403);
    });

    it('should return 400 for invalid data', () => {
      return request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: '',
          description: 'Test Description',
        })
        .expect(400);
    });
  });

  describe('/quizzes (GET) - List Quizzes', () => {
    beforeEach(async () => {
      await request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Active Quiz 1',
          description: 'Test Description',
          timeLimit: 30,
          isActive: true,
          maxRetakes: 3,
        });

      await request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Active Quiz 2',
          description: 'Test Description',
          timeLimit: 60,
          isActive: true,
          maxRetakes: 5,
        });

      await request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Inactive Quiz',
          description: 'Test Description',
          timeLimit: 30,
          isActive: false,
          maxRetakes: 3,
        });
    });

    it('should list active quizzes for authenticated user', () => {
      return request(app.getHttpServer())
        .get('/quizzes')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveLength(2);
          expect(res.body.every((q: any) => q.isActive === true)).toBe(true);
        });
    });

    it('should return 401 for unauthenticated request', () => {
      return request(app.getHttpServer())
        .get('/quizzes')
        .expect(401);
    });
  });

  describe('/quizzes/:id (GET) - Get Quiz Details', () => {
    let quizId: string;

    beforeEach(async () => {
      const quizResponse = await request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Detail Quiz',
          description: 'Test Description',
          timeLimit: 30,
          isActive: true,
          maxRetakes: 3,
        });
      quizId = quizResponse.body.id;
    });

    it('should get quiz details', () => {
      return request(app.getHttpServer())
        .get(`/quizzes/${quizId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.id).toBe(quizId);
          expect(res.body.title).toBe('Detail Quiz');
        });
    });

    it('should return 404 for non-existent quiz', () => {
      return request(app.getHttpServer())
        .get('/quizzes/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(404);
    });
  });

  describe('/quizzes/:id (PATCH) - Update Quiz', () => {
    let quizId: string;

    beforeEach(async () => {
      const quizResponse = await request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Update Quiz',
          description: 'Original Description',
          timeLimit: 30,
          isActive: true,
          maxRetakes: 3,
        });
      quizId = quizResponse.body.id;
    });

    it('should update quiz as admin', () => {
      return request(app.getHttpServer())
        .patch(`/quizzes/${quizId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Updated Quiz',
          description: 'Updated Description',
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.title).toBe('Updated Quiz');
          expect(res.body.description).toBe('Updated Description');
        });
    });

    it('should return 403 when user tries to update quiz', () => {
      return request(app.getHttpServer())
        .patch(`/quizzes/${quizId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: 'Hacked',
        })
        .expect(403);
    });
  });

  describe('/quizzes/:id (DELETE) - Delete Quiz', () => {
    let quizId: string;

    beforeEach(async () => {
      const quizResponse = await request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Delete Quiz',
          description: 'Test Description',
          timeLimit: 30,
          isActive: true,
          maxRetakes: 3,
        });
      quizId = quizResponse.body.id;
    });

    it('should delete quiz as admin', async () => {
      await request(app.getHttpServer())
        .delete(`/quizzes/${quizId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      return request(app.getHttpServer())
        .get(`/quizzes/${quizId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(404);
    });

    it('should return 403 when user tries to delete quiz', () => {
      return request(app.getHttpServer())
        .delete(`/quizzes/${quizId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });
  });

  describe('/quizzes/:quizId/questions (POST) - Add Question', () => {
    let quizId: string;

    beforeEach(async () => {
      const quizResponse = await request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Question Quiz',
          description: 'Test Description',
          timeLimit: 30,
          isActive: true,
          maxRetakes: 3,
        });
      quizId = quizResponse.body.id;
    });

    it('should add question to quiz as admin', () => {
      return request(app.getHttpServer())
        .post(`/quizzes/${quizId}/questions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          questionText: 'What is 2+2?',
          options: ['3', '4', '5', '6'],
          correctOptionIndex: 1,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.questionText).toBe('What is 2+2?');
          expect(res.body.options).toHaveLength(4);
          expect(res.body.correctOptionIndex).toBe(1);
          expect(res.body.order).toBe(1);
        });
    });

    it('should return 400 for less than 2 options', () => {
      return request(app.getHttpServer())
        .post(`/quizzes/${quizId}/questions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          questionText: 'Invalid?',
          options: ['one'],
          correctOptionIndex: 0,
        })
        .expect(400);
    });

    it('should return 400 for invalid correctOptionIndex', () => {
      return request(app.getHttpServer())
        .post(`/quizzes/${quizId}/questions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          questionText: 'What?',
          options: ['A', 'B', 'C'],
          correctOptionIndex: 10,
        })
        .expect(400);
    });

    it('should return 403 when user tries to add question', () => {
      return request(app.getHttpServer())
        .post(`/quizzes/${quizId}/questions`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          questionText: 'Question?',
          options: ['A', 'B'],
          correctOptionIndex: 0,
        })
        .expect(403);
    });
  });

  describe('/quizzes/:quizId/questions (GET) - List Questions', () => {
    let quizId: string;

    beforeEach(async () => {
      const quizResponse = await request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Question List Quiz',
          description: 'Test Description',
          timeLimit: 30,
          isActive: true,
          maxRetakes: 3,
        });
      quizId = quizResponse.body.id;

      await request(app.getHttpServer())
        .post(`/quizzes/${quizId}/questions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          questionText: 'Question 1?',
          options: ['A', 'B', 'C'],
          correctOptionIndex: 0,
        });

      await request(app.getHttpServer())
        .post(`/quizzes/${quizId}/questions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          questionText: 'Question 2?',
          options: ['X', 'Y', 'Z'],
          correctOptionIndex: 1,
        });
    });

    it('should list questions without correct answers for user', () => {
      return request(app.getHttpServer())
        .get(`/quizzes/${quizId}/questions`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveLength(2);
          expect(res.body[0]).not.toHaveProperty('correctOptionIndex');
          expect(res.body[0]).toHaveProperty('options');
        });
    });
  });

  describe('Questions Update and Delete', () => {
    let quizId: string;
    let questionId: string;

    beforeEach(async () => {
      const quizResponse = await request(app.getHttpServer())
        .post('/quizzes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'CRUD Quiz',
          description: 'Test Description',
          timeLimit: 30,
          isActive: true,
          maxRetakes: 3,
        });
      quizId = quizResponse.body.id;

      const questionResponse = await request(app.getHttpServer())
        .post(`/quizzes/${quizId}/questions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          questionText: 'Original Question?',
          options: ['A', 'B'],
          correctOptionIndex: 0,
        });
      questionId = questionResponse.body.id;
    });

    it('should update question as admin', () => {
      return request(app.getHttpServer())
        .patch(`/quizzes/${quizId}/questions/${questionId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          questionText: 'Updated Question?',
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.questionText).toBe('Updated Question?');
        });
    });

    it('should delete question as admin', async () => {
      await request(app.getHttpServer())
        .delete(`/quizzes/${quizId}/questions/${questionId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      return request(app.getHttpServer())
        .get(`/quizzes/${quizId}/questions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveLength(0);
        });
    });

    it('should return 403 when user tries to update question', () => {
      return request(app.getHttpServer())
        .patch(`/quizzes/${quizId}/questions/${questionId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          questionText: 'Hacked',
        })
        .expect(403);
    });
  });
});
