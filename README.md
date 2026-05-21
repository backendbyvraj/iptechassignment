# Project & Task Management System

This is a full-stack Project & Task Management System built as an assessment for Aptech Solutions. It features role-based access, background processing with a job queue, caching, and export functionality.

## Tech Stack

**Backend:** Node.js, Express, TypeScript, PostgreSQL, Redis, BullMQ, Prisma, JWT, Jest, Supertest
**Frontend:** React 18+, TypeScript, TailwindCSS, TanStack Query, React Hook Form, Zod, Day.js, dnd-kit
**Infrastructure:** Docker, docker-compose

## Project Structure

```
project-root/
├── backend/
│   ├── src/
│   │   ├── config/             # Environment variables, Prisma client, Redis client
│   │   ├── controllers/        # Handle incoming requests, validation, and orchestrate service calls
│   │   ├── middlewares/        # Authentication, error handling, rate limiting
│   │   ├── routes/             # API route definitions
│   │   ├── services/           # Business logic, database interactions, caching, queue management
│   │   ├── jobs/               # BullMQ job processors
│   │   ├── utils/              # Utility functions (errors, pagination)
│   │   ├── types/              # Custom TypeScript types
│   │   └── index.ts            # Main application entry point
│   ├── exports/              # Generated CSV files
│   ├── tests/                # Jest + Supertest integration tests
│   ├── package.json
│   ├── tsconfig.json
│   └── prisma/               # Prisma schema and migrations
├── frontend/
│   ├── src/
│   │   ├── components/         # Reusable UI components
│   │   ├── pages/              # Page-level components (Login, Dashboard, ProjectDetail)
│   │   ├── hooks/              # Custom React Query hooks for data fetching and mutations
│   │   ├── services/           # Axios instance + interceptor
│   │   ├── types/              # API response type definitions
│   │   ├── context/            # React Context for authentication state
│   │   └── App.tsx             # Main React application
│   ├── package.json
│   └── tsconfig.json
├── docker-compose.yml        # Docker setup for PostgreSQL, Redis, and Backend
├── .env.example              # Example environment variables
├── DESIGN.md                 # System Design Document
├── README.md
└── postman_collection.json   # Postman collection for API testing
```

## Setup and Run Instructions

### Prerequisites

- Docker and Docker Compose
- Node.js (v18 or higher) and npm

### 1. Backend Setup

Navigate to the project root and create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
# Edit .env with your desired values (e.g., strong JWT secrets, database credentials)
```

Start the Docker services (PostgreSQL and Redis):

```bash
docker-compose up -d db redis
```

Install backend dependencies and run Prisma migrations:

```bash
cd backend
npm install
npx prisma migrate dev --name init
npm run build
cd ..
```

Start the backend application (with hot reload):

```bash
docker-compose up backend
```

Alternatively, to run backend without Docker Compose for development:

```bash
cd backend
npm install
npx prisma migrate dev --name init
npm run dev
```

The backend will be running on `http://localhost:4000`.

### 2. Frontend Setup

In a new terminal, navigate to the `frontend` directory:

```bash
cd frontend
npm install
npm start
```

The frontend application will open in your browser, usually at `http://localhost:3000`.

### 3. Running Tests

Ensure Docker services (`db`, `redis`) are running. Then, from the `backend` directory:

```bash
npm test
```

## Environment Variables Explained

- `NODE_ENV`: Application environment (`development`, `production`, `test`)
- `PORT`: Port for the backend server (default: 4000)
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string
- `JWT_ACCESS_SECRET`: Secret key for signing access tokens
- `JWT_REFRESH_SECRET`: Secret key for signing refresh tokens
- `JWT_ACCESS_EXPIRES_IN`: Access token TTL (e.g., `15m`)
- `JWT_REFRESH_EXPIRES_IN`: Refresh token TTL (e.g., `7d`)
- `EXPORTS_DIR`: Directory to store exported CSV files (relative to backend root)
- `TEST_DATABASE_URL`: Separate database URL for Jest tests

## Key Decisions

- **Token Storage Approach:** Access tokens are sent in the response body and stored in local storage on the frontend for ease of use with Axios interceptors. Refresh tokens are also stored in local storage but are invalidated server-side in Redis to support logout functionality and prevent reuse.
- **Caching Design:** Implemented a cache-aside pattern using Redis for project listings and project details. Cache keys are structured to be easily invalidated upon relevant create/update/delete events (e.g., `projects:user:{userId}` for user's project list, `project:{projectId}` for project details). TTLs are set to 5 minutes for lists and 2 minutes for details.
- **RBAC Structure:** Role-Based Access Control is enforced at the service layer. Middleware (`auth.middleware.ts`) authenticates the user and attaches their ID to the request. Service functions then perform checks (e.g., `project.ownerId === userId` or `project.members.some(...)`) to determine authorization based on the user's role (owner or member) for specific actions.
- **Optimistic Updates (Frontend):** For task drag-and-drop on the Kanban board, optimistic updates are used with TanStack Query's `onMutate`, `onError`, and `onSettled` callbacks. This provides an immediate UI response for a smoother user experience, with automatic rollback and error toasts if the API call fails.
- **Error Handling:** Centralized error handling using a custom `AppError` class and a global Express error middleware (`errorHandler.middleware.ts`). Input validation is done using Zod schemas at the controller level, which integrates seamlessly with the error handler to provide consistent `422 VALIDATION_ERROR` responses.

## Known Limitations or Incomplete Sections

- **Frontend Export Polling UI:** While the backend export job and frontend polling logic are implemented, a dedicated UI section to display real-time export status (e.g., a progress bar or immediate download link on the project page) beyond the dashboard history is not yet built.
- **Real-time Updates:** The current implementation relies on polling for export status and cache invalidation. For truly real-time updates (e.g., when a task is updated by another user), WebSockets (e.g., Socket.IO) would be integrated.
- **Comprehensive Test Coverage:** While core authentication and project/task RBAC scenarios are covered, full end-to-end test coverage for all features (e.g., pagination, filtering, export flow) is not yet complete.

## Postman Collection

A `postman_collection.json` file is included in the repository root, covering all API endpoints with example request bodies and expected responses.

## Clean Git History

The repository follows a clean Git history with meaningful, incremental commit messages.