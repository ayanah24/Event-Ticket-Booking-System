# Eventide

Eventide is an event ticket booking application with a TypeScript/Express API and a React web client. Users can register, browse and search upcoming events, book tickets, and manage their bookings. Administrators can create, update, and delete events and add seats, subject to booking rules. The backend uses MongoDB as its real application database; `mongodb-memory-server` is used for automated tests only.

## Features

**For users:** registration and login, event browsing and filtering, ticket booking, personal booking history, and cancellation of eligible bookings.

**For administrators:** event creation and editing, event deletion (blocked while confirmed bookings exist), and adding seats.

| Area | Technology |
|---|---|
| Backend | Node.js, TypeScript, Express |
| Database | MongoDB with Mongoose |
| Authentication | JWT (`jsonwebtoken`), bcrypt password hashing |
| Validation | Zod |
| Backend tests | Jest, Supertest, MongoMemoryServer for tests |
| Frontend | React, TypeScript, Vite, React Router |
| Frontend tests | Vitest, React Testing Library |

## Screenshots

There are currently no image files in `docs/screenshots/` to embed.

## Architecture

### Project folders

```text
backend/
  src/
    controllers/  HTTP adapters; parse inputs and shape responses
    middleware/   authentication, admin authorization, validation and errors
    models/       Mongoose User, Event and Booking schemas
    routes/       HTTP method and path registration
    scripts/      administrative seed script
    services/     business operations
    tests/        Jest and Supertest API tests
    utils/        AppError, async wrapper, JWT and search query builder
    validators/   Zod request schemas and shared limits
  frontend/       React/Vite application
    src/
      api/        typed API calls and Axios client
      auth/       authentication context
      components/ shared route guards, navbar, modal and error boundary
      pages/      login, registration, events, bookings and admin screens
      tests/      Vitest and Testing Library tests
```

### Layers and request flow

Routes attach middleware and controllers. Controllers validate request data and delegate work to services; services contain business rules and use Mongoose models. Middleware handles authentication, admin checks, object ID/query validation, rate limiting, and centralized errors. Zod schemas validate request bodies and search queries. Utilities include the shared `AppError`, async controller wrapper, JWT functions, and a separate event query builder.

```mermaid
flowchart LR
  C[Client] --> R[Express route]
  R --> M[Auth / admin / validation middleware]
  M --> CT[Thin controller]
  CT --> V[Zod schema]
  V --> S[Service business logic]
  S --> DB[(MongoDB via Mongoose)]
  CT --> EH[Central error handler]
  S --> EH
  EH --> C
```

### Data model

```mermaid
erDiagram
  USER ||--o{ BOOKING : makes
  EVENT ||--o{ BOOKING : receives
  USER {
    ObjectId _id
    string name
    string email UK
    string password
    string role
    Date createdAt
    Date updatedAt
  }
  EVENT {
    ObjectId _id
    string eventCode UK
    string name
    string venue
    string category
    Date dateTime
    number price
    number seatsAvailable
    Date createdAt
    Date updatedAt
  }
  BOOKING {
    ObjectId _id
    ObjectId user FK
    ObjectId event FK
    number tickets
    number pricePerTicket
    number totalPrice
    Date bookedAt
    string status
    Date createdAt
    Date updatedAt
  }
```

### Design decisions and code quality

- Services own business logic so controllers remain HTTP-focused. For example, `bookingService` handles seat reservation, booking creation, cancellation, and user booking lookup.
- `AppError` carries expected HTTP errors to one error handler, which formats validation, duplicate-key, and unexpected errors centrally.
- A booking stores `pricePerTicket` and `totalPrice` at booking time, preserving the purchase price if an administrator later edits the event price.
- `canCancel` is calculated on the server from booking status and event time in `bookingService`; clients do not decide cancellation eligibility.
- Registration does not accept a role field into user creation: `authService.createUser` writes role `user`. Authentication loads the current user from MongoDB, so authorization uses the database role.
- Services and route modules each have a focused responsibility. Event search filter construction is separated into `utils/eventQueryBuilder.ts`. The pure `computeCanCancel` helper keeps its eligibility rule explicit and testable.

## Concurrency and data integrity

`bookingService.createBooking` reserves seats with a conditional `Event.findOneAndUpdate`: the event must still be in the future and have at least the requested seats; the same atomic update decrements the available count. Competing requests cannot both reserve the same last seat. If writing the booking fails after reservation, the service compensates by adding those seats back.

Cancellation checks ownership and event start time, then atomically changes a confirmed booking to cancelled using `findOneAndUpdate` filtered by booking ID, owner ID, and confirmed status. Only the request that flips the status restores seats, preventing a second cancellation from restoring them again.

The implementation does not use a MongoDB transaction. Reservation compensation covers a booking-write failure, but multi-document operations still have a crash window. A MongoDB replica set with transactions is a production upgrade for stronger all-or-nothing guarantees.

## Getting started

### Prerequisites

- Node.js and npm compatible with the package manifests.
- A MongoDB server for application data. Tests start an in-memory MongoDB server separately.

### Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Set these values in `backend/.env` (the checked-in example contains placeholders):

| Variable | Purpose |
|---|---|
| `PORT` | API port; default is `5000`. |
| `MONGO_URI` | MongoDB connection string. |
| `JWT_SECRET` | Signing key; at least 32 characters outside tests. |
| `JWT_EXPIRES_IN` | JWT expiry, e.g. `7d`. |
| `CLIENT_ORIGIN` | Allowed frontend origin for CORS. |
| `TRUST_PROXY_HOPS` | Non-production trusted proxy hop count; defaults to `0`. Production sets Express trust proxy to one hop. |
| `AUTH_RATE_LIMIT_WINDOW_MS` | Login/register limiter window in milliseconds. |
| `AUTH_RATE_LIMIT_MAX` | Login/register requests allowed per IP per window. |
| `API_RATE_LIMIT_WINDOW_MS` | General API limiter window in milliseconds. |
| `API_RATE_LIMIT_MAX` | General API requests allowed per IP per window. |
| `RATE_LIMITS_DISABLED` | Set to `true` to disable rate limits; limits are skipped in test mode. |
| `ADMIN_EMAIL` | Email used by the admin seed script. |
| `ADMIN_PASSWORD` | Password used by the admin seed script; production requires 16+ characters with lower/upper case, a number and a symbol. |

Seed the administrator and run the API:

```powershell
npm run seed:admin
npm run dev
```

The backend defaults to port `5000` and connects to the MongoDB URI in `MONGO_URI`.

### Frontend

```powershell
cd backend/frontend
npm install
```

`VITE_API_URL` selects the API base URL; the checked-in `.env.example` uses `http://localhost:5000/api`. Run the Vite development server with `npm run dev`; Vite is configured for port `5174` with `strictPort: true`.

### First run

1. Start MongoDB and configure the backend `.env`.
2. Run `npm run seed:admin`, then start the backend and frontend.
3. Sign in as the seeded administrator and create an event at `/admin`.
4. Register or sign in as a regular user, browse events, and book tickets.

## API reference

All paths below are relative to `/api`. Protected routes require `Authorization: Bearer <JWT>`. Admin routes additionally require the database user role `admin`.

| Method | Path | Auth | Body/query | Success | Main errors |
|---|---|---|---|---:|---|
| `GET` | `/health` | Public | — | 200 | — |
| `POST` | `/auth/register` | Public | `{name,email,password}` | 201 | 400 invalid input; 409 duplicate email |
| `POST` | `/auth/login` | Public | `{email,password}` | 200 | 400 invalid input; 401 invalid credentials |
| `GET` | `/auth/me` | User | — | 200 | 401 missing/invalid token |
| `GET` | `/events` | User | — | 200 | 401 |
| `GET` | `/events/search` | User | `name, venue, category, startDate, endDate, minPrice, maxPrice` | 200 | 400 invalid filters; 401 |
| `GET` | `/events/:id` | User | — | 200 | 400 malformed ID; 401; 404 |
| `POST` | `/events` | Admin | event fields | 201 | 400 invalid input; 401; 403; 409 duplicate event code |
| `PUT` | `/events/:id` | Admin | partial event fields | 200 | 400 invalid input/ID; 401; 403; 404; 409 duplicate code |
| `DELETE` | `/events/:id` | Admin | — | 204 | 400 malformed ID; 401; 403; 404; 409 confirmed bookings exist |
| `POST` | `/events/:id/add-seats` | Admin | `{seats}` | 200 | 400 invalid count/ID; 401; 403; 404 |
| `POST` | `/events/:id/book` | User | `{tickets}` | 201 | 400 invalid count, started event, or insufficient seats; 401; 404 |
| `GET` | `/bookings/me` | User | — | 200 | 401 |
| `POST` | `/bookings/:id/cancel` | User | — | 200 | 400 started event/invalid ID; 401; 403 not owner; 404; 409 already cancelled |
| `GET` | `/test/protected` | Test mode only (authenticated) | — | 200 | 401 |
| `GET` | `/test/admin-only` | Test mode only (admin) | — | 200 | 401; 403 |

Registration:

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{"name":"A User","email":"user@example.com","password":"example-password"}
```

```json
{"user":{"id":"<user-id>","name":"A User","email":"user@example.com","role":"user"},"error":null}
```

Login:

```json
{"email":"user@example.com","password":"example-password"}
```

```json
{"token":"<jwt>","user":{"id":"<user-id>","name":"A User","email":"user@example.com","role":"user"},"error":null}
```

Book and cancel:

```http
POST /api/events/<event-id>/book
Authorization: Bearer <jwt>
Content-Type: application/json
```

```json
{"tickets":2}
```

Successful booking response has `status: "success"` and a `booking` containing `tickets`, `pricePerTicket`, `totalPrice`, and `status: "confirmed"`.

```http
POST /api/bookings/<booking-id>/cancel
Authorization: Bearer <jwt>
```

```json
{"status":"success","message":"Booking cancelled successfully","booking":{"status":"cancelled"}}
```

Expected and unexpected API errors use this envelope (validation errors may also include `details`):

```json
{"error":{"message":"Invalid credentials"},"message":"Invalid credentials"}
```

## Business rules

| Rule | Enforcement | Test file |
|---|---|---|
| Event codes are unique and normalized to uppercase. | Unique MongoDB index and create/update validation/service duplicate-key handling. | `events.create.test.ts`, `events.update.test.ts` |
| Ticket count is an integer from 1 through the configured maximum (1000). | `createBookingSchema`. | `bookings.create.test.ts`, `edge-cases.test.ts` |
| Past or started events cannot be booked; start-time equality is rejected. | Conditional seat reservation requires `dateTime > now`. | `bookings.create.test.ts`, `edge-cases.test.ts` |
| A booking keeps the price at booking time. | Booking stores a price-per-ticket and total-price snapshot. | `bookings.create.test.ts`, `edge-cases.test.ts` |
| Cancellation belongs to the booking owner, is allowed only before start, and restores seats once. | Owner/status checks and atomic status transition. | `bookings.cancel.test.ts`, `edge-cases.test.ts` |
| Events with confirmed bookings cannot be deleted. | Event service returns 409 before deletion. | `edge-cases.test.ts` |

## Testing

The backend followed red/green/refactor TDD for the feature work: test commits precede implementation commits in the Git history. Frontend tests were added alongside or after their UI implementation; the repository history does not establish a strict frontend test-first sequence for every component. Coverage runs reported below were run on **2026-12-13**.

### Coverage run summaries

Backend command: `npm run test:coverage`

```text
Test Suites: 17 passed, 17 total
Tests:       114 passed, 114 total
All files:   90.36% Stmts | 73.38% Branch | 98.38% Funcs | 90.22% Lines
```

Frontend command: `npm test -- --coverage`

```text
Test Files  10 passed (10)
Tests       30 passed (30)
Coverage    73.36% statements | 73.74% branches | 68.18% functions | 73.36% lines
```

Vitest produced JSON/HTML coverage artifacts; the percentages above are calculated from `coverage-final.json`. Raw run summaries are recorded in [docs/test-report.md](docs/test-report.md).

### Backend test files

Counts below are test declarations in each file; parameterized `it.each` declarations expand to multiple executed cases. Jest reported 114 executed tests total.

| File | Declarations | Coverage |
|---|---:|---|
| `auth.login.test.ts` | 5 | Login success, JWT, invalid credentials and validation |
| `auth.middleware.test.ts` | 9 | Authentication, expiry, deleted users, admin authorization |
| `auth.register.test.ts` | 7 | Registration, role default, validation and password hashing |
| `events.create.test.ts` | 5 | Event creation, validation and duplicate code |
| `events.update.test.ts` | 8 | Partial update, invalid values, duplicate code and authorization |
| `events.delete.test.ts` | 5 | Delete, malformed/unknown IDs and authorization |
| `events.list.test.ts` | 2 | Upcoming list and authentication |
| `events.search.test.ts` | 7 | Search filters, validation, escaping and route ordering |
| `events.addSeats.test.ts` | 5 | Admin seat addition and input/auth failures |
| `bookings.create.test.ts` | 9 | Booking, price snapshots, capacity, validation and concurrency |
| `bookings.cancel.test.ts` | 8 | Cancellation ownership, timing, concurrency and seat restoration |
| `bookings.me.test.ts` | 3 | Current-user bookings and empty/auth states |
| `security.hardening.test.ts` | 8 | HTTP hardening, limits, injection, errors, JWT and input bounds |
| `security.authz.test.ts` | 6 | Admin route coverage, IDOR, role escalation, token rejection |
| `edge-cases.test.ts` | 9 | Pricing, times, limits, concurrency and seat accounting |
| `additional.features.test.ts` | 6 | CORS, role guard, event-by-ID and `/me` regressions |
| `health.test.ts` | 1 | Health endpoint |

Key tested areas include authentication and authorization, event create/list/search/update/delete, booking and cancellation, add-seats, user booking history, security hardening, and the edge cases listed below.

## Edge cases handled

| Edge case | Tested behavior | Test file |
|---|---|---|
| Two users compete for the last seat. | Exactly one booking succeeds. | `bookings.create.test.ts`, `edge-cases.test.ts` |
| Parallel cancellation requests. | One cancellation restores seats once. | `bookings.cancel.test.ts` |
| Event price changes after booking. | Booking price snapshot remains unchanged. | `bookings.create.test.ts`, `edge-cases.test.ts` |
| Booking/cancellation at exact event start. | Both are rejected. | `edge-cases.test.ts` |
| Invalid or excessive ticket count. | Zero, negative, decimal, string, NaN and oversized values are rejected. | `bookings.create.test.ts`, `edge-cases.test.ts` |
| Event code case/whitespace duplicates. | Normalized duplicates are rejected. | `events.create.test.ts`, `events.update.test.ts` |
| Registration submits `role: "admin"`. | Created user remains a regular user. | `additional.features.test.ts`, `security.authz.test.ts` |
| Another user cancels a booking. | Request returns 403; booking and seats remain unchanged. | `bookings.cancel.test.ts`, `security.authz.test.ts` |
| Malformed/nonexistent IDs. | Malformed IDs return 400 and unknown records return 404 where applicable. | `events.*.test.ts`, `bookings.cancel.test.ts` |
| NoSQL operator values or regex metacharacters in search. | Invalid operator-shaped inputs are rejected; search text metacharacters are treated literally. | `security.hardening.test.ts`, `events.search.test.ts` |
| Delete event with confirmed bookings. | Returns 409 and preserves the event. | `edge-cases.test.ts` |

## Security

The API uses expiring JWTs verified with HS256, bcrypt password hashing, database-backed user/role lookup, Zod validation, Helmet, a single-origin CORS allowlist, configurable rate limiting, and a 10 KB JSON body limit. Unknown production errors return a generic message. The repository includes `.env.example` placeholders and ignores `.env`; configure real secrets outside version control. Registration always creates a regular user.

The frontend stores the JWT in `localStorage`. This is convenient for session restoration but makes cross-site scripting the main token theft risk; avoid unsafe HTML and apply a strong content-security policy if deployment architecture supports it.

## My AI usage

This repository history contains AI co-author trailers naming Claude Opus 5.5 on requested commits. In this working session, Codex was used to inspect the repository, run tests/builds, and draft this README from verified files and command output. The checked-out repository does not contain `prompts/` or an exported full chat history, so this README cannot provide those records or verify other tools and individual actions.

The Git history demonstrates test-first backend work through paired test and feature commits, plus explicit refactor commits. It also records an example where an AI-assisted test fixture used timestamp-based email addresses and collided under parallel creation; the fixture was changed to generate distinct addresses. No claim is made here that a human reviewed every diff or performed manual end-to-end testing, because the repository does not provide evidence to verify those activities.

AI helped summarize the existing architecture and test results. The risk is that generated documentation can overstate behavior or testing; endpoint details and numerical results here were checked against routes, validators, package scripts, tests, and executed commands. A useful improvement would be to keep prompts and review notes in a versioned, privacy-checked project record if the team wants that audit trail.

## Known limitations and future improvements

- Multi-document booking operations do not use transactions; a replica-set transaction could strengthen crash consistency.
- There is no payment integration, seat-hold expiry, waitlist, or email confirmation in the checked-in API/UI.
- Event list/search results are capped at 100; cursor/page pagination is not implemented.
- Frontend tests were not consistently committed before implementation, unlike the backend feature workflow.
- JWTs are stored in `localStorage`, which exposes them to successful XSS.
- Event deletion performs a confirmed-booking check before deleting; this is not a transaction spanning booking creation and deletion.

## Deployment

**Live URL:** `<not-deployed>` (placeholder; this repository has no deployed URL).

The configuration supports a Render-hosted API, a Vercel-hosted Vite frontend, and MongoDB Atlas. These are deployment instructions, not a claim that the application is currently deployed.

1. **MongoDB Atlas:** create a database and database user, then configure Atlas network access so the Render service can reach the cluster. Copy the generated connection URI for `MONGO_URI`; keep the password in the hosting provider's environment settings.
2. **Render API:** create a web service from the repository with backend root directory `backend/`. Install/build using `npm ci --include=dev && npm run build` so TypeScript is available during compilation; set the start command to `npm start`. Configure the environment variables in the table below. Render supplies `PORT`; the server listens on that value. The API exposes `/api/health` for health checks.
3. **Vercel frontend:** create a project using root directory `backend/frontend/`, build command `npm run build`, and output directory `dist`. `vercel.json` rewrites application paths to the SPA entry point. Set `VITE_API_URL` to the deployed API base URL ending in `/api`.
4. Set backend `CLIENT_ORIGIN` to the deployed Vercel origin (scheme and hostname, without the `/api` path). Seed the administrator after the backend has its environment variables and MongoDB connection configured: run `npm run seed:admin` from the backend service context with `ADMIN_EMAIL` and `ADMIN_PASSWORD` present.

| Variable | Provider | Value |
|---|---|---|
| `PORT` | Render | Supplied by Render; the server reads it. |
| `NODE_ENV` | Render | `production`. |
| `MONGO_URI` | Render | Atlas connection URI. |
| `JWT_SECRET` | Render | Unique random secret, at least 32 characters. |
| `JWT_EXPIRES_IN` | Render | Token lifetime, for example `7d`. |
| `CLIENT_ORIGIN` | Render | Deployed Vercel frontend origin. |
| `AUTH_RATE_LIMIT_WINDOW_MS`, `AUTH_RATE_LIMIT_MAX` | Render | Optional auth limit configuration; defaults are 900000 ms and 10 requests. |
| `API_RATE_LIMIT_WINDOW_MS`, `API_RATE_LIMIT_MAX` | Render | Optional general API limit configuration; defaults are 900000 ms and 1000 requests. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Render | Seed administrator credentials; use a strong unique password. |
| `VITE_API_URL` | Vercel | Deployed backend base URL ending in `/api`. |

`TRUST_PROXY_HOPS` remains configurable outside production; in production the app sets Express `trust proxy` to one hop for the hosting proxy. Set up a post-deploy health check against `/api/health`. If the selected hosting plan sleeps inactive services, its first request after sleep may be delayed while the service starts.

## Project structure for reviewers

- Use `git log --oneline --reverse` to inspect the backend's test/feature commit sequence and refactors.
- No `prompts/` directory or exported prompt archive is present in this checkout.
- Test and coverage summaries are in [docs/test-report.md](docs/test-report.md); the command-generated coverage artifacts are under ignored coverage directories.
- Start code review at `backend/src/routes/`, `backend/src/services/`, `backend/src/models/`, and `backend/src/tests/`.
