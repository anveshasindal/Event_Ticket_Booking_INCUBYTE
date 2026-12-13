# EventPass — Event Ticket Booking System (TDD Kata)

A full-stack Event Ticket Booking System built using Test-Driven Development (Red -> Green -> Refactor), layered Node.js/Express backend architecture, persistent file-based SQLite storage with atomic transactions, and a React + Tailwind CSS frontend.

## Tech Stack
- **Backend:** Node.js (ESM), Express, SQLite (`better-sqlite3`), Zod, JWT (`jsonwebtoken`), `bcryptjs`, Vitest, Supertest
- **Frontend:** React, Vite, Tailwind CSS
- **CI/CD:** GitHub Actions (runs backend tests and frontend production build on push)

## Architecture Overview
The backend uses a layered architecture (`routes -> controllers -> services -> repositories -> db`) with dependency injection via `createApp(db)`:
- `backend/src/db/database.js` — Initializes the persistent SQLite file and creates `users`, `events`, and `bookings` tables with `UNIQUE`, `CHECK`, and `FOREIGN KEY` constraints (`WAL` mode enabled).
- `backend/src/validators/` — Zod schemas for runtime input validation (including strict whole-number ticket counts >= 1).
- `backend/src/middleware/` — JWT verification (`authenticate`), role-based access control (`requireAdmin`), and centralized error handling (`errorHandler`).
- `backend/src/repositories/` — Parameterized SQL queries and atomic transaction helper.
- `backend/src/services/` — Business rules (unique `event_code`, atomic seat updates, past-event guard, price snapshot on booking, owner-only and single-use cancellation).
- `backend/src/controllers/` & `backend/src/routes/` — HTTP handlers and route bindings.

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health and SQLite connectivity check |
| `POST` | `/api/auth/register` | Public | Register user (`user` or `admin`) and return JWT |
| `POST` | `/api/auth/login` | Public | Log in and return JWT |
| `GET` | `/api/auth/me` | JWT | Get currently logged-in user |
| `GET` | `/api/events` | JWT | List upcoming events sorted by date |
| `GET` | `/api/events/search` | JWT | Filter by `name`, `venue`, `category`, `startDate`/`endDate`, `minPrice`/`maxPrice` |
| `POST` | `/api/events` | Admin | Create new event (rejects duplicate `event_code` with 409) |
| `PUT` | `/api/events/:id` | Admin | Update event (rejects duplicate `event_code` with 409) |
| `DELETE` | `/api/events/:id` | Admin | Delete event |
| `POST` | `/api/events/:id/book` | JWT | Atomically book tickets and save price snapshot |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats to an existing event |
| `GET` | `/api/bookings/me` | JWT | View logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | JWT | Owner-only cancel before event starts; atomically restores seats |

## Local Setup & Run Instructions

### Prerequisites
- Node.js 20+ and npm

### 1. Clone the Repository
```bash
git clone https://github.com/anveshasindal/Event_Ticket_Booking_INCUBYTE.git
cd Event_Ticket_Booking_INCUBYTE
```

### 2. Setup and Run Backend
```bash
cd backend
cp .env.example .env
npm install
npm test
npm run dev
```
Backend runs at `http://localhost:5000` and saves data to `backend/data/events.sqlite`.

### 3. Setup and Run Frontend
Open a second terminal from the project root:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`. Register an **Admin** account to create events and add seats, or a **User** account to search, book, and cancel tickets.

## Screenshots

### Events Dashboard, Search & Booking
![Events Dashboard](screenshots/events-dashboard.png)

### My Bookings & Cancellation
![My Bookings](screenshots/my-bookings.png)

### Admin Panel (Event CRUD & Add Seats)
![Admin Panel](screenshots/admin-panel.png)

## Test Report
All tests run against isolated temporary file-based SQLite databases created and cleaned up per test (`cd backend && npm test`):

```text
✓ tests/health.test.js   (2 tests)  — Health check & real SQLite file/schema verification
✓ tests/auth.test.js     (7 tests)  — Register, admin role, duplicate email (409), validation (400), login, JWT guard
✓ tests/events.test.js   (7 tests)  — Auth/admin guards, CRUD, unique event_code on create/update (409), multi-field search
✓ tests/bookings.test.js (6 tests)  — Atomic booking, price snapshot, invalid ticket counts, past-event guard, add-seats, owner-only cancel, seat restoration, double-cancel block

Test Files  4 passed (4)
     Tests  22 passed (22)
```

## My AI Usage

- Used Google Gemini while working on this to move faster on boilerplate and project setup.
- Kept things in a Red -> Green -> Refactor loop instead of generating the whole app together. Ran the failing Vitest and Supertest cases locally first, then built out the Express layers and SQLite queries to make them pass.
- Took help scaffolding the React and Tailwind UI (login, events search, booking modal, cancellations, admin panel) and the GitHub Actions workflow, then verified all the flows manually.
- Bounced edge cases like wrapping seat booking and cancellation inside SQLite transactions, strict Zod validation, saving price snapshots, and enforcing past-event rules on the backend instead of relying only on disabled frontend buttons.
- Did a refactor pass to clean up duplicate ID parsing between controllers once all 22 tests were green.
- Added `Co-authored-by` trailers on commits where AI helped and saved the unedited chat in `prompts/`.