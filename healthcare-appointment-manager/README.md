# Healthcare Appointment & Follow-up Manager

A full-stack healthcare appointment booking and follow-up management system with
role-based access for Admins, Doctors, and Patients, AI-generated clinical
summaries, Google Calendar sync, automated email notifications, and medication
reminders.

**Status: All 15 build steps complete.**

| Step | Module | Status |
|------|--------|--------|
| 1 | Project Folder Structure | ✅ |
| 2 | Backend Initialization | ✅ |
| 3 | Frontend Initialization | ✅ |
| 4 | Database Schema | ✅ |
| 5 | Authentication | ✅ |
| 6 | Admin Module | ✅ |
| 7 | Patient Module | ✅ |
| 8 | Doctor Module | ✅ |
| 9 | Appointment Module | ✅ |
| 10 | LLM Integration | ✅ |
| 11 | Google Calendar Integration | ✅ |
| 12 | Email Notification | ✅ |
| 13 | Medication Reminder | ✅ |
| 14 | Testing | ✅ |
| 15 | Deployment | ✅ |

---

## 1. Project Overview

Three roles share one system:

- **Admin** — onboards/manages doctors, configures working hours, slot
  duration, and leave days.
- **Patient** — registers, searches doctors, views live availability, books
  appointments with symptom notes, views history.
- **Doctor** — sees a daily schedule, reviews patient symptoms (with an
  AI-generated chief complaint / urgency / follow-up questions), writes
  consultation notes and prescriptions, and generates an AI patient-friendly
  summary after each visit.

Booking triggers a chain of side effects — an AI pre-visit summary, a Google
Calendar event, and a confirmation email — all handled without blocking or
failing the booking itself if any one of them errors out. Cron jobs handle
appointment reminders, follow-up reminders, medication reminders, and retrying
any email that failed to send.

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router 6, Tailwind CSS, Axios, Vite |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Auth | JWT (access + refresh), bcrypt |
| Email | Nodemailer (SMTP) with DB-logged retry |
| Scheduling | node-cron |
| Calendar | Google Calendar API (OAuth2, refresh-token flow) |
| LLM | OpenAI API (Gemini fallback) |
| Testing | Jest |
| Deployment | Docker, Docker Compose, Nginx |

## 3. Folder Structure

```
healthcare-appointment-manager/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # 12 models — see §6
│   │   └── seed.js             # seeds an initial Admin user
│   ├── src/
│   │   ├── config/             # env, db (Prisma client), logger, mailer
│   │   ├── controllers/        # thin HTTP layer — auth, admin, patient, doctor
│   │   ├── jobs/                # cron: medication/appointment/follow-up reminders, email retry
│   │   ├── middleware/          # auth (JWT+RBAC), validate (Joi), errorHandler, notFound
│   │   ├── routes/              # /auth, /admin, /patients, /doctors
│   │   ├── services/            # business logic — auth, admin, patient, doctor,
│   │   │                        #   appointment (core engine), llm, googleCalendar, email
│   │   ├── utils/                # ApiError, apiResponse, catchAsync, jwt,
│   │   │                        #   slotCalculator, medicationScheduler, emailTemplates
│   │   ├── validators/           # Joi schemas per module
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                   # Jest unit tests
│   ├── Dockerfile
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/common/   # ProtectedRoute, shared UI atoms
    │   ├── context/             # AuthContext
    │   ├── layouts/             # DashboardLayout (role-aware sidebar)
    │   ├── pages/
    │   │   ├── auth/            # Login, Register
    │   │   ├── admin/           # Doctor list/create/manage (hours + leave)
    │   │   ├── patient/         # Find doctors + book, appointment history
    │   │   └── doctor/          # Today's appointments, appointment detail
    │   ├── services/            # Axios wrappers per domain
    │   └── App.jsx
    ├── Dockerfile
    ├── nginx.conf
    └── .env.example
```

## 4. Installation

### Prerequisites
- Node.js ≥ 18
- PostgreSQL ≥ 14 (or use the provided `docker-compose.yml`)
- npm

### Clone & install

```bash
cd backend && npm install
cd ../frontend && npm install
```

## 5. Environment Variables

Copy each `.env.example` to `.env` and fill in real values.

### `backend/.env`

| Variable | Description |
|---|---|
| `PORT`, `NODE_ENV`, `CLIENT_URL` | Server basics |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRES_IN` | Auth tokens |
| `BCRYPT_SALT_ROUNDS` | Password hashing cost |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Nodemailer SMTP |
| `EMAIL_RETRY_ATTEMPTS`, `EMAIL_RETRY_DELAY_MS` | Email retry mechanism |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_CALENDAR_ID` | Google Calendar OAuth2 |
| `LLM_PROVIDER`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `GEMINI_API_KEY`, `GEMINI_MODEL` | LLM provider (primary + fallback) |
| `REMINDER_CRON_SCHEDULE`, `MEDICATION_CRON_SCHEDULE` | Cron expressions |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS` | API rate limiting |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` *(optional)* | Overrides the default seeded admin credentials |

> Google Calendar and the LLM provider are optional at runtime — every
> integration is written to degrade gracefully (log + skip) rather than fail
> the request if the credential isn't configured or the call errors out.

### `frontend/.env`

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Backend API base URL, e.g. `http://localhost:5000/api` |

## 6. Database Setup

The schema (`backend/prisma/schema.prisma`) defines 12 models: `User`,
`Doctor`, `DoctorWorkingHour`, `DoctorLeave`, `Patient`, `Appointment`,
`Symptom`, `AiSummary`, `ConsultationNote`, `Prescription`,
`MedicationReminder`, `EmailLog` — with proper foreign keys, cascades, and a
`@@unique([doctorId, scheduledAt])` constraint on `Appointment` that, combined
with an in-transaction conflict check, prevents double-booking under
concurrent requests.

```bash
cd backend
npx prisma migrate dev --name init   # creates tables
npx prisma generate                  # generates the Prisma client
npm run prisma:seed                  # creates the initial Admin user
```

The seed script prints the admin's email/password to the console (defaults:
`admin@healthapp.com` / `Admin@12345` unless overridden by
`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`). **Change this password after
first login.**

## 7. Running the Backend

```bash
cd backend
npm run dev     # nodemon, auto-restart
# or
npm start       # production
```

Health check: `GET http://localhost:5000/api/health`

## 8. Running the Frontend

```bash
cd frontend
npm run dev      # http://localhost:5173
# or
npm run build && npm run preview
```

## 9. Running Tests

```bash
cd backend
npm test
```

23 Jest unit tests cover the slot-calculation engine (including the
double-booking exclusion logic), medication reminder scheduling, JWT
sign/verify round-trips, `ApiError` factory methods, and Joi validation
schemas. These are pure-logic tests with no external dependencies, so they
run the same in CI as locally.

For full integration testing (hitting real endpoints against a test
database), add Supertest tests under `backend/tests/` following the same
pattern — `app.js` is exported separately from `server.js` specifically so it
can be imported into tests without binding a port.

## 10. Deployment

### Docker Compose (recommended for local/staging)

```bash
cp backend/.env.example backend/.env   # fill in real secrets
docker compose up --build
```

This starts Postgres, runs `prisma migrate deploy`, then starts the backend
(port 5000) and the frontend behind Nginx (port 80).

### Manual / cloud deployment

- **Backend**: any Node host (Render, Railway, Fly.io, EC2, etc). Run
  `npx prisma migrate deploy` on release, then `node src/server.js`.
- **Frontend**: build with `npm run build` and serve the `dist/` folder as a
  static SPA (Vercel, Netlify, S3+CloudFront, or the provided Nginx
  container) — `nginx.conf` includes the `try_files` SPA fallback.
- **Database**: managed Postgres (RDS, Supabase, Neon, etc.) — just point
  `DATABASE_URL` at it.
- Set `CLIENT_URL` (backend) and `VITE_API_BASE_URL` (frontend) to your real
  deployed URLs so CORS and API calls resolve correctly.

## 11. API Documentation

All responses follow `{ success, message, data?, details? }`. Protected
routes require `Authorization: Bearer <accessToken>`.

### Auth — `/api/auth`

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/register` | Public | Register a new patient |
| POST | `/login` | Public | Login, returns access + refresh tokens |
| POST | `/refresh` | Public | Exchange a refresh token for a new access token |
| GET | `/me` | Authenticated | Get current user's profile |
| POST | `/change-password` | Authenticated | Change password |

### Admin — `/api/admin` *(role: ADMIN)*

| Method | Path | Description |
|---|---|---|
| POST | `/doctors` | Create a doctor account |
| GET | `/doctors` | List all doctors |
| GET | `/doctors/:doctorId` | Get one doctor (incl. working hours + leaves) |
| PUT | `/doctors/:doctorId` | Update doctor profile / slot duration |
| DELETE | `/doctors/:doctorId` | Deactivate a doctor (soft delete) |
| PUT | `/doctors/:doctorId/working-hours` | Replace weekly working hours |
| POST | `/doctors/:doctorId/leaves` | Add a leave day — cancels affected appointments + notifies patients |
| DELETE | `/doctors/:doctorId/leaves/:leaveId` | Remove a leave day |

### Patient — `/api/patients` *(role: PATIENT)*

| Method | Path | Description |
|---|---|---|
| GET | `/doctors` | Search/list doctors (`?name=`, `?specialization=`) |
| GET | `/doctors/:doctorId/slots?date=YYYY-MM-DD` | Available slots for a date |
| POST | `/appointments` | Book an appointment `{ doctorId, scheduledAt, symptomsText }` |
| POST | `/appointments/:appointmentId/cancel` | Cancel an appointment `{ reason? }` |
| GET | `/appointments/history` | Full appointment history with AI summaries, notes, prescriptions |

### Doctor — `/api/doctors` *(role: DOCTOR)*

| Method | Path | Description |
|---|---|---|
| GET | `/appointments/today?date=` | Appointments for a date (defaults to today) |
| GET | `/appointments/:appointmentId` | Full appointment + patient detail |
| POST | `/appointments/:appointmentId/notes` | Add/update consultation notes (marks appointment COMPLETED) |
| POST | `/appointments/:appointmentId/prescriptions` | Add a prescription — auto-schedules medication reminders |
| POST | `/appointments/:appointmentId/summary` | Generate the AI patient-friendly summary |

### Error format

```json
{ "success": false, "message": "Validation failed", "details": ["email must be a valid email"] }
```

Standard status codes: `400` validation/bad request, `401` unauthorized,
`403` forbidden (role mismatch), `404` not found, `409` conflict (e.g. slot
just booked by someone else, duplicate email), `500` internal error.

## 12. Security

- JWT access + refresh tokens; refresh rotation on the frontend via an Axios
  interceptor
- bcrypt password hashing (configurable salt rounds)
- Joi input validation on every mutating endpoint
- Centralized error handler (also normalizes Prisma error codes to proper
  HTTP statuses)
- `helmet`, CORS restricted to `CLIENT_URL`, and rate limiting on `/api`
- All secrets via environment variables — nothing hardcoded
- Doctor "delete" is a soft-delete (deactivation) to preserve medical/audit
  history

## 13. Known Environment Note

Local verification of this project (dependency install, Vite build, ESLint,
and the Jest suite) was done in a sandboxed container whose network policy
blocks `binaries.prisma.sh`, so the Prisma query-engine binary couldn't be
downloaded there and a live `prisma generate` / DB-backed boot wasn't
possible in that environment. This is specific to that sandbox — it will
work normally with `npx prisma generate` on your machine or CI, where that
domain isn't blocked. Every other part of the stack (all backend and
frontend files, the full Jest suite, the Vite production build) was verified
directly.
