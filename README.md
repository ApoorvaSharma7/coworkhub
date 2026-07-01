# CoWorkHub — Coworking Space Management Platform

A backend-engineering course project: a platform where members discover and book desks/meeting
rooms in coworking spaces, and workspace owners manage their spaces, bookings, and occupancy.

Built with **Node.js, Express, and MongoDB (Mongoose)** on the backend, and **plain HTML/CSS/JS**
on the frontend, styled in a minimal, Apple-inspired aesthetic. The whole app is served from a
single Express server, so it deploys as one unit.

---

## Features

- **Authentication & security** — JWT-based auth, password hashing (bcrypt), RBAC with three
  roles (`member`, `owner`, `admin`), Helmet security headers, rate limiting, `express-session`
  and `cookie-parser` wired in as middleware.
- **Workspace & membership management** — owners create/edit/delete coworking spaces and their
  desks/meeting rooms; admins manage membership plans; members subscribe to plans.
- **Desk & meeting room bookings** — members pick a date/time slot, the API detects scheduling
  clashes, calculates price, and stores the booking; users can cancel their own bookings and
  owners can cancel bookings on their workspaces.
- **Occupancy & booking history** — owner dashboard shows today's occupancy rate, all-time booking
  counts, revenue, and the most-booked rooms (via a MongoDB aggregation pipeline); members see
  their full booking history.
- **AI Workspace Assistant** — a `/api/ai/recommend` endpoint that calls the OpenAI API (with a
  simple keyword-matching fallback if no API key is configured) to recommend a workspace from a
  natural-language description — demonstrates basic LLM integration and prompt engineering.
- **Tests** — Jest + Supertest + an in-memory MongoDB instance cover the auth, workspace, room,
  and booking flows.

## Tech stack

| Layer     | Tech                                                                 |
|-----------|-----------------------------------------------------------------------|
| Frontend  | HTML, CSS, vanilla JavaScript (no framework, no build step)          |
| Backend   | Node.js, Express.js                                                  |
| Database  | MongoDB with Mongoose ODM                                            |
| Auth      | JSON Web Tokens (JWT), bcrypt password hashing, RBAC middleware      |
| Testing   | Jest, Supertest, mongodb-memory-server                               |
| AI        | OpenAI Chat Completions API (optional, graceful fallback if unset)   |

## Project structure

```
coworkhub/
├── backend/
│   ├── server.js                 # Express app entry point
│   ├── src/
│   │   ├── config/db.js          # Mongoose connection
│   │   ├── models/                # User, Workspace, Room, Booking, Membership
│   │   ├── middleware/            # auth (JWT), role (RBAC), logger (fs), errorHandler
│   │   ├── controllers/           # business logic per resource
│   │   ├── routes/                # Express routers, versioned under /api/v1
│   │   ├── utils/                 # asyncHandler, generateToken
│   │   └── seed/seed.js           # demo data seeder
│   ├── tests/                     # Jest + Supertest API tests
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── index.html                 # landing + browse workspaces
    ├── login.html / register.html
    ├── workspace-detail.html      # room selection + booking
    ├── dashboard.html             # member dashboard (bookings, membership, AI assistant)
    ├── owner-dashboard.html       # owner/admin dashboard (workspaces, bookings, occupancy)
    ├── css/style.css
    └── js/                        # api.js, auth.js, and one file per page
```

## Getting started

### Prerequisites
- Node.js 18+
- A MongoDB instance (local install, or a free cluster on MongoDB Atlas)

### 1. Install dependencies

```bash
cd backend
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and set at minimum:

```
MONGO_URI=mongodb://127.0.0.1:27017/coworkhub
JWT_SECRET=some_long_random_string
SESSION_SECRET=another_long_random_string
```

`OPENAI_API_KEY` is optional — leave it blank and the AI assistant will use a simple
keyword-matching fallback instead of calling OpenAI.

### 3. (Optional) seed demo data

```bash
npm run seed
```

This creates three demo accounts (password for all: `password123`):

| Role   | Email                  |
|--------|-------------------------|
| Admin  | admin@coworkhub.dev     |
| Owner  | owner@coworkhub.dev     |
| Member | member@coworkhub.dev    |

...plus two demo workspaces with desks/meeting rooms and three membership plans.

### 4. Run the app

```bash
npm run dev     # with nodemon, auto-restarts on changes
# or
npm start
```

Then open **http://localhost:5000** — the backend serves both the API (`/api/...`) and the
static frontend from the same port.

### 5. Run tests

```bash
npm test
```

---

## API overview

All routes are available under both `/api/v1` and `/api` (unversioned alias for convenience).

| Method | Route                                   | Access          | Description |
|--------|------------------------------------------|-----------------|--------------|
| POST   | `/api/auth/register`                     | Public          | Create an account (member or owner) |
| POST   | `/api/auth/login`                        | Public          | Log in, returns a JWT |
| GET    | `/api/auth/me`                           | Private         | Current user's profile |
| GET    | `/api/workspaces`                        | Public          | List/search workspaces (paginated) |
| GET    | `/api/workspaces/:id`                    | Public          | Workspace details + its rooms |
| POST   | `/api/workspaces`                        | Owner/Admin     | Create a workspace |
| PUT    | `/api/workspaces/:id`                    | Owner/Admin     | Update a workspace |
| DELETE | `/api/workspaces/:id`                    | Owner/Admin     | Delete a workspace |
| GET    | `/api/workspaces/mine/list`              | Owner/Admin     | Workspaces you own |
| GET    | `/api/workspaces/:workspaceId/rooms`     | Public          | List rooms/desks in a workspace |
| POST   | `/api/workspaces/:workspaceId/rooms`     | Owner/Admin     | Add a desk/room |
| PUT    | `/api/rooms/:id`                         | Owner/Admin     | Update a desk/room |
| DELETE | `/api/rooms/:id`                         | Owner/Admin     | Remove a desk/room |
| POST   | `/api/bookings`                          | Private         | Book a desk/room (with clash detection) |
| GET    | `/api/bookings/mine`                     | Private         | Your booking history (paginated) |
| GET    | `/api/bookings/workspace/:workspaceId`   | Owner/Admin     | Bookings for a workspace |
| PATCH  | `/api/bookings/:id/cancel`                | Private         | Cancel a booking |
| GET    | `/api/memberships/plans`                 | Public          | List membership plans |
| POST   | `/api/memberships/plans`                 | Admin           | Create a plan |
| PUT    | `/api/memberships/plans/:id`             | Admin           | Update a plan |
| DELETE | `/api/memberships/plans/:id`             | Admin           | Delete a plan |
| POST   | `/api/memberships/subscribe`              | Private         | Subscribe to a plan |
| GET    | `/api/memberships/mine`                  | Private         | Your membership history |
| PATCH  | `/api/memberships/:id/cancel`             | Private         | Cancel a membership |
| GET    | `/api/occupancy/:workspaceId`            | Owner/Admin     | Occupancy stats & booking analytics |
| POST   | `/api/ai/recommend`                      | Private         | AI-powered workspace recommendation |

## Deployment (GitHub + a Node host)

1. Push this repo to GitHub.
2. Deploy `backend/` to any Node host (Render, Railway, Fly.io, etc.):
   - Build command: `npm install`
   - Start command: `npm start`
   - Environment variables: same keys as `.env.example` (use a MongoDB Atlas connection string
     for `MONGO_URI` in production).
3. Since the frontend is served statically by Express (`server.js` serves `../frontend`), there's
   nothing extra to deploy — one service serves everything.
4. API versioning is already in place (`/api/v1/...`), so future breaking changes can ship under
   `/api/v2` without affecting existing clients.

## Notes on scope

This project intentionally stays within the syllabus: core Node.js modules (`fs`, streams),
Express fundamentals, custom middleware, JWT/RBAC security, MongoDB + Mongoose CRUD with
pagination, basic testing/deployment practices, and a lightweight LLM integration. It avoids
extra complexity (no ORM beyond Mongoose, no frontend framework/build tooling, no payment
gateway) so the implementation stays readable and demonstrates the concepts clearly.
