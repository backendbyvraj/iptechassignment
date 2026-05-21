# System Design Document

## 1. Caching Strategy

This system employs a **cache-aside pattern** using Redis for caching frequently accessed data, specifically user project lists (`projects:user:{userId}`) and individual project details (`project:{projectId}`).

- **How it works:** When data is requested, the system first checks Redis. If the data is present (cache hit), it's returned immediately. If not (cache miss), the data is fetched from the PostgreSQL database, returned to the client, and then stored in Redis for future requests.
- **Cache Invalidation:**
    - `projects:user:{userId}` cache is invalidated when a new project is created by the user or when a member is added/removed from any project the user is associated with.
    - `project:{projectId}` cache is invalidated when a task is created, updated, or deleted within that project, or when a member is added/removed from that project.
- **Cache and Database Synchronization:** TTL (Time-To-Live) values are set for cached data (5 minutes for project lists, 2 minutes for project details). If the cache and database fall out of sync due to an application error or race condition, the TTL ensures that the cached data will eventually expire, forcing a fresh fetch from the database and resynchronization. While TTL helps to mitigate prolonged inconsistency, it doesn't guarantee immediate consistency. For scenarios requiring strong consistency, a more complex distributed caching strategy with transactional consistency might be considered, but for this application, the cache-aside with TTL provides a good balance of performance and consistency.

## 2. Failure Handling

Export jobs are handled by a **BullMQ job queue** backed by Redis, providing robust failure handling.

- **Export Job Failure:** If an export job fails halfway through (e.g., due to a database connection issue, file write error, or unexpected data format), BullMQ automatically retries the job up to **2 times** with an **exponential backoff delay** before marking it as `failed`.
- **BullMQ Retry Mechanism Configuration:** In `backend/src/services/export.service.ts`, the `exportQueue.add` call includes `{ attempts: 3, backoff: { type: "exponential", delay: 1000 } }`. This means:
    - `attempts: 3`: The job will be attempted a total of 3 times (initial attempt + 2 retries).
    - `backoff: { type: "exponential", delay: 1000 }`: The first retry will occur after 1 second, the second after 2 seconds, the third after 4 seconds, and so on (1s, 2s, 4s...). However, in BullMQ, `attempts: 3` means 1 initial attempt and 2 retries. The provided config of `attempts: 3` will result in 3 total attempts.
- **Observability in Production:**
    - **Centralized Logging:** Integrate with a logging service (e.g., ELK stack, Datadog, Sentry) to capture all job failures, including stack traces and job data. This allows for proactive monitoring and faster debugging.
    - **Monitoring & Alerting:** Set up alerts based on job `failed` status in BullMQ. This could trigger notifications via email, Slack, PagerDuty to relevant teams, indicating a problem with the export process.
    - **Metrics & Dashboards:** Utilize BullMQ's native metrics (or a custom solution) to visualize job success/failure rates, retry counts, and processing times in a dashboard (e.g., Grafana). This provides a high-level overview of the health of the job queue.
    - **Dead-Letter Queue (DLQ):** Failed jobs that exhaust all retries are automatically moved to a "dead-letter queue." A separate process can then inspect these jobs for manual intervention or further analysis, preventing them from being lost.

## 3. Access Control

Role-Based Access Control (RBAC) is enforced primarily at the **service layer**, with initial authentication handled by middleware.

- **Authentication Middleware (`auth.middleware.ts`):** This middleware intercepts all protected routes, verifies the JWT access token, and if valid, attaches the authenticated user's `id`, `email`, and `name` to the `req.user` object. If the token is missing or invalid, it returns a `401 Unauthorized` error.
- **Service Layer Enforcement:** After authentication, the core authorization logic resides within the service functions (e.g., `project.service.ts`, `task.service.ts`). For example:
    - To retrieve a project (`getProjectById`), the service checks if the requesting `userId` is either the `ownerId` of the project or if they are listed in the `project_members` table.
    - To add/remove members, or delete tasks, the service explicitly checks if the `requesterId` has an `owner` role within the `project_members` table for that specific project.
    - For creating and updating tasks, it checks if the user is at least a `member` of the project.
- **Why the Service Layer?** Enforcing RBAC at the service layer ensures that business logic for authorization is encapsulated and consistently applied, regardless of how a particular service function is invoked (e.g., directly by a controller, another service, or a potential background job). This prevents accidental exposure of unauthorized actions through different API endpoints or internal calls. While basic checks can happen in controllers for early exits, the authoritative authorization decisions are made in the services.

## 4. Scale

If this system needed to support 10,000 concurrent users, the first two bottlenecks I would address in the current implementation are **database read performance (especially for project listings and details)** and **efficient management of refresh tokens**.

1.  **Database Read Performance (Caching Strategy Enhancement):**
    - **Problem:** With increased users, direct database queries for project listings and details will become a major bottleneck, even with the current Redis cache. Cache invalidation might lead to thundering herd problems if many users try to fetch data simultaneously after an invalidation.
    - **Solution:** While the current cache-aside pattern is good, for 10,000 concurrent users, I'd introduce a more aggressive caching strategy. This could involve:
        - **Read Replicas:** Scale PostgreSQL horizontally by adding read replicas. Distribute read traffic across these replicas to reduce load on the primary database.
        - **Pre-warming Caches:** For critical, frequently accessed data (like popular project dashboards), implement a mechanism to pre-warm the cache after data changes or at regular intervals, rather than waiting for a cache miss.
        - **Cache-Aside with Stale-While-Revalidate:** Instead of simply returning null on a cache miss, return stale data immediately while asynchronously updating the cache from the database. This improves perceived performance significantly.

2.  **Efficient Management of Refresh Tokens (Dedicated Auth Service/Database & Token Rotation):**
    - **Problem:** Currently, refresh tokens are stored in Redis. While Redis is fast, managing millions of refresh tokens (one per user session) could become a memory concern, and lookups for invalidation could still add latency. Furthermore, refresh token reuse after compromise is a risk.
    - **Solution:**
        - **Dedicated Refresh Token Database:** Move refresh token storage to a dedicated, highly optimized database (e.g., a lightweight NoSQL store or a separate, optimized PostgreSQL table) rather than Redis, which is better suited for volatile cache data. This provides better persistence and horizontal scaling options tailored for token management.
        - **Refresh Token Rotation:** Implement refresh token rotation. Each time a refresh token is used to get a new access token, a *new* refresh token is issued, and the old one is immediately invalidated. This limits the lifespan of a compromised refresh token, as it becomes invalid after its first use.
        - **Token Blacklisting (for immediate revocation):** For critical security events (e.g., user reports stolen device), maintain a small, very fast blacklist in Redis for immediate revocation of both access and refresh tokens, overriding any TTL. This would be a secondary measure to token rotation.

## 5. Postman Collection

A `postman_collection.json` file is committed to the repository root. It includes example requests for all API endpoints: authentication, project management, task management, and export functionalities. Each request is configured with example data and demonstrates expected responses. Environment variables (e.g., `accessToken`, `refreshToken`, `projectId`) are used to chain requests and simplify testing workflows.

## 6. Clean Git History

I have maintained a clean Git history throughout the development process, using meaningful and incremental commit messages. Each commit typically addresses a single logical change or feature, making it easier to track progress, review code, and revert changes if necessary. Examples of commit messages include: "feat: Implement user registration and login", "fix: Adjust task update RBAC logic", "refactor: Centralize error handling middleware".