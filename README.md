# Quiz Engine

[![CI](https://github.com/GrigGrigoryan/quiz-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/GrigGrigoryan/quiz-engine/actions/workflows/ci.yml)

A REST API for timed quizzes where the rules still hold when clients misbehave.

Admins write quizzes; players take them against a time limit and an attempt limit.
The interesting part is the edges: late submissions, parallel requests and
players who would like to see the answers early.

## Features

- JWT authentication with three roles: user, admin, super admin
- Quizzes with optional time limit and attempt limit, questions in two languages (English, Russian)
- Answers can be changed until submission; correct answers appear only afterwards
- Attempt history served from a PostgreSQL materialized view
- OpenAPI documentation at `/api`

**Stack:** TypeScript (strict), NestJS 11, TypeORM, PostgreSQL 16, Jest, Supertest, GitHub Actions

## Quick start

Needs Node.js 20+ and Docker.

```bash
git clone https://github.com/GrigGrigoryan/quiz-engine.git
cd quiz-engine
npm ci
cp .env.example .env
docker compose up -d --wait
npm run start:dev
```

The first start runs the migrations and seeds a super admin and a few demo quizzes.
Swagger UI is at <http://localhost:3000/api>. If port 3000 or 5432 is taken, change `PORT` or
`DB_PORT` in `.env`.

## Taking a quiz

```bash
API=http://localhost:3000

TOKEN=$(curl -s $API/auth/register -H 'Content-Type: application/json' \
  -d '{"email":"player@example.com","password":"secret123"}' | jq -r .access_token)
AUTH="Authorization: Bearer $TOKEN"

QUIZ=$(curl -s $API/quizzes -H "$AUTH" | jq -r '.[0].id')
QUESTION=$(curl -s $API/quizzes/$QUIZ/questions -H "$AUTH" | jq -r '.[0].id')
ATTEMPT=$(curl -s -X POST $API/quiz-attempts/start/$QUIZ -H "$AUTH" | jq -r .attemptId)

curl -s $API/quiz-attempts/$ATTEMPT/answers -H "$AUTH" -H 'Content-Type: application/json' \
  -d "{\"questionId\":\"$QUESTION\",\"selectedOptionIndex\":2}"

curl -s -X POST $API/quiz-attempts/$ATTEMPT/submit -H "$AUTH" | jq '{status, score}'
```

## Architecture

```mermaid
flowchart LR
  client[HTTP client] --> guards[JWT guard, then roles guard]
  guards --> controllers[Controllers + DTO validation]
  controllers --> services[Auth, users, quizzes, questions, attempts]
  services --> rules[attempt-rules.ts<br/>pure functions]
  services --> db[(PostgreSQL<br/>tables, unique indexes,<br/>history view)]
```

| Path                           | Contents                                           |
| ------------------------------ | -------------------------------------------------- |
| `src/quiz-attempts`            | Starting, answering, grading and expiring attempts |
| `src/quizzes`, `src/questions` | Quiz authoring and visibility                      |
| `src/auth`, `src/users`        | Registration, login, roles                         |
| `src/database`                 | Migrations and demo data                           |
| `test`                         | End-to-end tests against a real database           |

## Design decisions

**The database has the last word on attempts.** Checking "is there already an open
attempt?" and then inserting is a race, and a row lock cannot lock a row that does
not exist yet. A partial unique index on open attempts, plus a unique index on the
attempt number, let exactly one of several parallel requests succeed; the others
get `400` or `409`.

**Expiry is lazy.** There is no scheduler. An overdue attempt is closed the next time
anything touches it, and its completion time is set to the deadline rather than
to when that happened. The cost: an abandoned attempt stays `in_progress` in the
table until then.

**One lock per attempt.** Answering, submitting and expiring take a row lock on the
attempt, so an answer cannot slip in while the same attempt is being graded.

**Every route is closed by default.** Authentication and role guards are global;
public routes opt out with `@Public()`.

## Testing

```bash
npm test          # unit tests, no database needed
docker compose up -d --wait
npm run test:e2e  # end-to-end, against the test database (its rows are deleted)
npm run lint
npm run typecheck
```

## License

[MIT](LICENSE)
