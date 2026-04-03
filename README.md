# Finance Dashboard API

A backend assignment project for finance data processing, access control, and dashboard analytics. The API is built with Node.js, Express, and SQLite, and demonstrates:

- user and role management
- active or inactive user status
- financial record CRUD with filtering
- dashboard summary aggregation APIs
- backend-enforced role-based access control
- validation, error handling, rate limiting, and tests

## Tech Stack

- Node.js
- Express
- SQLite via `node-sqlite3-wasm`
- JWT authentication with `jsonwebtoken`
- Password hashing with `bcryptjs`
- Validation with `express-validator`
- Rate limiting with `express-rate-limit`
- Integration tests with Jest and Supertest

## Role Model

- `viewer`: can access dashboard summaries only
- `analyst`: can read financial records and dashboard summaries
- `admin`: can manage users and perform full financial record CRUD

## Project Structure

```text
src/
  app.js
  config/
    database.js
  controllers/
    authController.js
    dashboardController.js
    recordController.js
    userController.js
  middleware/
    auth.js
    errorHandler.js
    rateLimiter.js
    validators.js
  models/
    recordModel.js
    userModel.js
  routes/
    authRoutes.js
    dashboardRoutes.js
    recordRoutes.js
    userRoutes.js
  services/
    authService.js
    dashboardService.js
    recordService.js
    userService.js
  utils/
    finance.js
    ranges.js
    response.js
tests/
  auth.test.js
  dashboard.test.js
  records.test.js
  users.test.js
```

The code follows a controller -> service -> model separation:

- controllers handle HTTP concerns
- services enforce business rules and access logic
- models contain SQL and persistence details

## Data Modeling Notes

### Users

Users are stored with:

- `name`
- `email`
- `password`
- `role`
- `status`
- timestamps
- soft delete support via `deleted_at`

### Financial Records

Financial records are stored with:

- `amount_cents`
- `type`
- `category`
- `record_date`
- `notes`
- `created_by`
- `updated_by`
- timestamps
- soft delete support via `deleted_at`

### Why `amount_cents`

Amounts are persisted as integer cents instead of floating point values. This avoids rounding drift in totals and lets the dashboard aggregations stay precise.

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Install and Run

```bash
npm install
copy .env.example .env
npm run seed
npm run dev
```

The API runs on `http://localhost:3000` by default.

## Environment Variables

```env
PORT=3000
NODE_ENV=development
JWT_SECRET=replace_with_a_strong_secret
JWT_EXPIRES_IN=7d
DB_PATH=./data/finance-dashboard.db
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
```

## API Overview

All responses use this envelope:

```json
{
  "success": true,
  "message": "Human readable message",
  "data": {}
}
```

Validation failures return `422`:

```json
{
  "success": false,
  "message": "Validation failed.",
  "errors": [
    {
      "field": "email",
      "message": "A valid email is required."
    }
  ]
}
```

## Authentication Endpoints

### `POST /api/auth/register`

Registers a user and returns a JWT.

Example body:

```json
{
  "name": "Asha",
  "email": "asha@example.com",
  "password": "password123",
  "role": "analyst"
}
```

Note: allowing `role` at registration is an assessment convenience so the reviewer can quickly exercise all access paths. In a real system, role assignment would usually be admin-only.

### `POST /api/auth/login`

Authenticates a user and returns a JWT.

### `GET /api/auth/me`

Returns the authenticated user's profile.

## User Management Endpoints

All user endpoints require authentication.

### `GET /api/users`

Admin only. Supports:

- `page`
- `limit`
- `search`
- `role`
- `status`

### `POST /api/users`

Admin only. Creates a managed user account.

### `GET /api/users/:id`

Accessible by the same user or an admin.

### `PATCH /api/users/:id`

Accessible by the same user or an admin.

- non-admin users can update their own `name`, `email`, and `password`
- admins can also update `role` and `status`

### `DELETE /api/users/:id`

Admin only. Soft-deletes a user. Self-archival is blocked.

## Financial Record Endpoints

### Access Rules

- viewers: no record access
- analysts: read-only access
- admins: full CRUD access

### `GET /api/records`

Available to analysts and admins.

Supported filters:

- `page`
- `limit`
- `search`
- `type`
- `category`
- `from`
- `to`
- `minAmount`
- `maxAmount`

### `GET /api/records/:id`

Available to analysts and admins.

### `POST /api/records`

Admin only.

Example body:

```json
{
  "amount": 2500.75,
  "type": "income",
  "category": "Consulting",
  "record_date": "2026-03-15",
  "notes": "Monthly advisory retainer"
}
```

### `PATCH /api/records/:id`

Admin only. Partial updates are supported.

### `DELETE /api/records/:id`

Admin only. Soft-deletes a financial record.

## Dashboard Summary API

### `GET /api/dashboard/summary`

Available to viewers, analysts, and admins.

Supported query params:

- `from`
- `to`
- `trendBy` with values `month` or `week`
- `recentLimit`

Response sections:

- `totals`
- `categoryTotals`
- `trends`
- `recentActivity`

Example response shape:

```json
{
  "filters": {
    "from": "2026-01-01",
    "to": "2026-03-31",
    "trendBy": "month",
    "recentLimit": 5
  },
  "totals": {
    "totalIncome": 12000,
    "totalExpenses": 3400,
    "netBalance": 8600,
    "recordCount": 8
  },
  "categoryTotals": [
    {
      "category": "Sales",
      "totalIncome": 9500,
      "totalExpenses": 0,
      "netBalance": 9500,
      "recordCount": 1
    }
  ],
  "trends": [
    {
      "period": "2026-01",
      "totalIncome": 9500,
      "totalExpenses": 1800,
      "netBalance": 7700,
      "recordCount": 2
    }
  ],
  "recentActivity": []
}
```

## Access Control Implementation

Access control is enforced at the backend using middleware and service checks:

- `authenticate` verifies JWTs and blocks deleted or inactive accounts
- `authorize(...roles)` restricts endpoints by role
- user service methods also protect self-service versus admin-only updates

This keeps authorization rules close to the API boundary while still preserving business checks in the service layer.

## Validation and Error Handling

The project demonstrates:

- request validation with `express-validator`
- `401` for missing or invalid authentication
- `403` for permission failures and inactive accounts
- `404` for missing resources
- `409` for duplicate email conflicts
- `422` for invalid request payloads
- global error formatting middleware

## Optional Enhancements Included

- JWT authentication
- pagination on list APIs
- filtering on record and user listing
- soft delete for users and records
- rate limiting
- seed script
- integration tests

## Running Tests

```bash
npm test
```

The tests run against an in-memory SQLite database and cover:

- authentication flows
- user management
- financial record permissions and CRUD
- dashboard summary aggregation

## Assumptions and Tradeoffs

1. `role` is accepted on self-registration for demo convenience.
2. Financial records are shared organization-level records, not user-owned records.
3. Viewers can access dashboard summaries but not raw financial records.
4. Soft-deleted users remain unavailable for login and future queries.
5. SQLite is used because it keeps setup simple for an assessment project while still exercising real persistence and SQL aggregation.
