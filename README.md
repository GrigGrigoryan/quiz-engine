# Quiz Engine API

A scalable Quiz Engine API built with NestJS, PostgreSQL, and TypeORM featuring user authentication, role-based access control, and comprehensive quiz management.

## Features

- JWT-based authentication with role-based access (Admin/User/Super Admin)
- Quiz management with time limits and retake controls
- Question management with multiple-choice answers
- Quiz attempt tracking with detailed results
- Materialized views for optimized read performance
- Comprehensive Swagger/OpenAPI documentation
- Full test coverage with Jest

## Tech Stack

- **Runtime**: Node.js 22.17
- **Framework**: NestJS 10.x
- **Database**: PostgreSQL 16 (Alpine)
- **ORM**: TypeORM 0.3.x
- **Authentication**: JWT + Passport
- **Validation**: class-validator
- **Documentation**: Swagger/OpenAPI
- **Testing**: Jest + Supertest

## Quick Start

### 1. Installation

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env
```

### 2. Configure Environment

Edit `.env` file:

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=quiz_engine

# JWT (IMPORTANT: Change in production!)
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d

# Application
PORT=3000
NODE_ENV=development
```

### 3. Start Databases

```bash
# Starts both development and test databases
docker compose up -d
```

This creates two PostgreSQL containers:

- **Development DB**: Port 5432 → `quiz_engine`
- **Test DB**: Port 5455 → `quiz_engine_test`

### 4. Seed Database (Optional)

Populate with sample data:

```bash
npm run seed
```

**Demo Credentials:**

- Super Admin: set by `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD`
- Student: `student@example.com` / `student123`

### 5. Run Application

```bash
# Development mode (with hot reload)
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

### 6. Access Application

- **Frontend**: http://localhost:3000
- **API Documentation**: http://localhost:3000/api
- **Swagger UI**: Interactive API testing

## API Overview

### Authentication

| Method | Endpoint         | Description             |
| ------ | ---------------- | ----------------------- |
| POST   | `/auth/register` | Register new user       |
| POST   | `/auth/login`    | Login and get JWT token |

### Users

| Method | Endpoint          | Description              | Role        |
| ------ | ----------------- | ------------------------ | ----------- |
| GET    | `/users/me`       | Get current user profile | Any         |
| GET    | `/users`          | List all users           | Admin       |
| PATCH  | `/users/:id/role` | Update user role         | Super Admin |

### Quizzes

| Method | Endpoint       | Description      | Role  |
| ------ | -------------- | ---------------- | ----- |
| POST   | `/quizzes`     | Create quiz      | Admin |
| GET    | `/quizzes`     | List quizzes     | Any   |
| GET    | `/quizzes/:id` | Get quiz details | Any   |
| PATCH  | `/quizzes/:id` | Update quiz      | Admin |
| DELETE | `/quizzes/:id` | Delete quiz      | Admin |

### Questions

| Method | Endpoint                         | Description     | Role  |
| ------ | -------------------------------- | --------------- | ----- |
| POST   | `/quizzes/:quizId/questions`     | Add question    | Admin |
| GET    | `/quizzes/:quizId/questions`     | List questions  | Any   |
| PATCH  | `/quizzes/:quizId/questions/:id` | Update question | Admin |
| DELETE | `/quizzes/:quizId/questions/:id` | Delete question | Admin |

### Quiz Attempts

| Method | Endpoint                       | Description         | Role |
| ------ | ------------------------------ | ------------------- | ---- |
| POST   | `/quiz-attempts/start/:quizId` | Start quiz attempt  | Any  |
| POST   | `/quiz-attempts/:id/answers`   | Submit answer       | Any  |
| POST   | `/quiz-attempts/:id/submit`    | Submit quiz         | Any  |
| GET    | `/quiz-attempts/:id/result`    | Get quiz result     | Any  |
| GET    | `/quiz-attempts/history`       | Get attempt history | Any  |

## Taking a Quiz (Quick Guide)

1. **Register/Login** → Get JWT token
2. **Browse Quizzes** → `GET /quizzes`
3. **Start Quiz** → `POST /quiz-attempts/start/:quizId`
4. **Answer Questions** → `POST /quiz-attempts/:attemptId/answers`
5. **Submit Quiz** → `POST /quiz-attempts/:attemptId/submit`
6. **View Results** → Returned on submit or `GET /quiz-attempts/:attemptId/result`

### Example with cURL

```bash
# 1. Register
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"student@example.com","password":"student123"}'

# 2. Login (save the token)
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student@example.com","password":"student123"}'

# 3. List quizzes
curl -X GET http://localhost:3000/quizzes \
  -H "Authorization: Bearer YOUR_TOKEN"

# 4. Start quiz
curl -X POST http://localhost:3000/quiz-attempts/start/QUIZ_ID \
  -H "Authorization: Bearer YOUR_TOKEN"

# 5. Submit answer
curl -X POST http://localhost:3000/quiz-attempts/ATTEMPT_ID/answers \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"questionId":"QUESTION_ID","selectedOptionIndex":2}'

# 6. Submit quiz
curl -X POST http://localhost:3000/quiz-attempts/ATTEMPT_ID/submit \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Database Schema

### Core Tables

- **users**: User accounts with roles (USER, ADMIN, SUPER_ADMIN)
- **quizzes**: Quiz definitions with time limits and retake settings
- **questions**: Multiple-choice questions with correct answers
- **quiz_attempts**: User quiz attempts with scores and status
- **answers**: User's submitted answers

### Materialized Views (Performance Optimization)

- **quiz_attempt_summary**: Pre-computed attempt details with quiz info
- **quiz_summary**: Quiz statistics with question/attempt counts
- **answer_detail**: Answer details with question information

Materialized views significantly improve read performance by pre-computing joins and aggregations.

## Testing

The project includes comprehensive unit tests and end-to-end (e2e) tests with **fully automated test environment setup**.

### Unit Tests

Unit tests test individual services and components in isolation:

```bash
# Run all unit tests
npm run test

# Run tests in watch mode (auto-rerun on changes)
npm run test:watch

# Generate coverage report
npm run test:cov

# Debug tests
npm run test:debug
```

**Coverage**: ~1,300 lines of unit tests covering:

- Authentication service
- User management
- Quiz operations
- Question management
- Quiz attempt handling

### End-to-End (E2E) Tests

E2E tests test the complete application flow with a real database.

**🚀 Simple Setup** - Just run the tests!

```bash
# Run e2e tests (requires Docker containers to be running)
npm run test:e2e

# Run e2e tests in watch mode
npm run test:e2e:watch

# Run all tests (unit + e2e)
npm run test:all
```

**Prerequisites:**

- Docker containers must be running: `docker compose up -d`
- Test database auto-creates tables via TypeORM synchronization
- No manual setup required!

**Test Coverage:**

- 54 e2e tests across 3 test suites
- Authentication flows (register, login, JWT validation)
- Quiz management (create, update, list, delete)
- Question management
- Quiz attempts (start, answer, submit, results)
- Role-based access control

### Test Environment Details

**Both databases managed by single docker-compose:**

- Development: Port 5432 → `quiz_engine` (persistent storage)
- Testing: Port 5455 → `quiz_engine_test` (persistent storage)
- Both start with `docker compose up -d`
- Complete isolation between environments

**Configuration:**

- Single `.env` file for all environments
- App uses `TEST_DB_*` variables when `NODE_ENV='test'`
- App uses `DB_*` variables for development
- No database seeding in tests (clean slate for each run)

## Key Features

### Time Limits

- Quizzes can have optional time limits (in minutes)
- Timer starts when quiz attempt begins
- Auto-submit when time expires
- Only submitted answers are scored

### Retake Management

- Configure max retakes per quiz
- `-1` for unlimited retakes
- `null` for system default
- Attempt number tracked automatically

### Role-Based Access

**Super Admin:**

- Manage user roles
- Full system access

**Admin:**

- Create/edit/delete quizzes and questions
- View all quiz data including correct answers

**User:**

- Take active quizzes
- View own results and history
- Cannot see correct answers until quiz is submitted

### Security Features

- Passwords hashed with bcrypt (10 salt rounds)
- JWT authentication with configurable expiration
- Input validation on all endpoints
- Protection against unauthorized access to other users' data

## Project Structure

```
src/
├── auth/               # Authentication (JWT, login, register)
├── users/              # User management
├── quizzes/            # Quiz CRUD operations
├── questions/          # Question management
├── quiz-attempts/      # Quiz taking and results
├── common/             # Shared utilities, guards, decorators
├── config/             # Configuration (DB, JWT, Swagger)
└── database/           # Migrations and seeds
```

## Seeded Data

Running `npm run seed` creates:

- **Super Admin**: set by `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD`
- **6 Sample Quizzes**:
  - JavaScript Fundamentals (15 min, 3 retakes, 5 questions)
  - TypeScript Basics (20 min, unlimited retakes, 5 questions)
  - NestJS Framework (25 min, 5 retakes, 6 questions)
  - Database and SQL (30 min, default retakes, 5 questions)
  - Git Version Control (no limit, unlimited retakes, 4 questions)
  - REST API Design (20 min, 3 retakes, 3 questions) - Inactive

The seed script is idempotent and safe to run multiple times.

## Common Development Workflows

### Fresh Start (Clean Environment)

```bash
# 1. Clone and install
git clone <repository-url>
cd quiz-engine
npm install

# 2. Set up environment
cp .env.example .env
# Edit .env with your settings

# 3. Start database
docker compose up -d

# 4. Seed data (optional but recommended for development)
npm run seed

# 5. Start development server
npm run start:dev

# 6. Run tests to verify everything works
npm run test:e2e
```

### Daily Development

```bash
# Start databases (if not running)
docker compose up -d

# Start dev server with hot reload
npm run start:dev

# In another terminal, run tests in watch mode
npm run test:watch

# Or run e2e tests
npm run test:e2e
```

### Before Committing Code

```bash
# Run linter
npm run lint

# Run all tests
npm run test:all

# Build to verify no compilation errors
npm run build
```

### Database Management

```bash
# Reset database (drop all data and reseed)
npm run db:reset

# Just seed without dropping
npm run seed

# View database logs
docker compose logs postgres

# Connect to database directly
docker exec -it quiz-engine-db psql -U postgres -d quiz_engine
```

### Running Only Specific Tests

```bash
# Run specific unit test file
npm run test -- auth.service.spec.ts

# Run specific e2e test suite (requires docker compose up -d)
NODE_ENV=test jest --config ./test/jest-e2e.json --testNamePattern="Authentication"

# Run tests matching a pattern
npm run test -- --testNamePattern="should register"
```

### Switching Between Environments

**Development → Production Build:**

```bash
# Build the application
npm run build

# Set production environment
export NODE_ENV=production

# Run production server
npm run start:prod
```

**Running Tests Alongside Development:**

```bash
# Terminal 1: Development server (port 3000, db port 5432)
npm run start:dev

# Terminal 2: E2E tests (port 3001, db port 5455)
npm run test:e2e:watch

# Both run simultaneously without conflicts!
```

### Clean Up Everything

```bash
# Stop and remove all Docker containers
docker compose down -v

# Remove build artifacts
rm -rf dist

# Remove dependencies (for fresh reinstall)
rm -rf node_modules
npm install
```

## Available NPM Scripts

| Script               | Description                             |
| -------------------- | --------------------------------------- |
| `start`              | Start application (production mode)     |
| `start:dev`          | Start with hot reload (development)     |
| `start:debug`        | Start in debug mode                     |
| `start:prod`         | Start built application                 |
| `build`              | Build application for production        |
| `test`               | Run unit tests                          |
| `test:watch`         | Run unit tests in watch mode            |
| `test:cov`           | Generate test coverage report           |
| `test:e2e`           | Run e2e tests (requires docker running) |
| `test:e2e:watch`     | Run e2e tests in watch mode             |
| `test:all`           | Run both unit and e2e tests             |
| `seed`               | Seed database with sample data          |
| `db:reset`           | Drop, migrate, and reseed database      |
| `lint`               | Run ESLint and fix issues               |
| `format`             | Format code with Prettier               |
| `migration:generate` | Generate new migration                  |
| `migration:run`      | Run pending migrations                  |
| `migration:revert`   | Revert last migration                   |

## Troubleshooting

### Database Connection Issues

```bash
# Check if PostgreSQL is running
docker ps

# View logs
docker compose logs postgres

# Restart database
docker compose restart postgres
```

### Port Already in Use

```bash
# Change PORT in .env file
PORT=3001
```

### Module Not Found Errors

```bash
# Clear and reinstall
rm -rf node_modules dist
npm install
```

### Token Expiration

If you get 401 errors, your JWT token may have expired. Login again to get a new token.

## Performance Optimizations

- **Materialized Views**: Pre-computed summaries for fast reads
- **Pessimistic Locking**: Prevents race conditions in quiz submissions
- **Transactions**: Ensures data consistency
- **Indexes**: Strategic indexing on foreign keys and lookup fields
- **Concurrent Refresh**: Non-blocking materialized view updates

## Production Deployment

Before deploying to production:

1. **Change JWT Secret**: Use a strong, random secret key
2. **Change Super Admin Password**: Update default credentials
3. **Enable HTTPS**: Use SSL/TLS for all connections
4. **Set NODE_ENV**: `NODE_ENV=production`
5. **Database Backups**: Configure regular backups
6. **Rate Limiting**: Add API rate limiting
7. **Monitoring**: Set up logging and monitoring

## License

MIT

---

**Documentation**: Visit http://localhost:3000/api for interactive API documentation when the application is running.
