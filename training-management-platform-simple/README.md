# Simple Training Management Platform

This version keeps the original API/data-model layout, class controllers and services, Sequelize migrations, and centralized JSON routing. It intentionally excludes Swagger, Winston, Convict, JWT, npm workspaces, cloud-build files, Postman files, environment-specific settings files, and message catalogues.

## Setup

```powershell
cd C:\SwabhavDrive\nodejs-nexsales\training-management-platform-simple
Copy-Item .env.example .env
# Edit the database password, then create training_management_simple_db in PostgreSQL.
npm.cmd run install:all
npm.cmd run db:migrate
npm.cmd run db:seed
npm.cmd run dev
```

Routes are declared in `training-management-api/app/configs/route.config.json`. The loader dynamically creates each controller once, resolves named middleware, binds controller methods, and registers all endpoints. Database schema changes use migrations only; `sequelize.sync()` is not used.

Available APIs are `/api/v1/health`, Department CRUD/restore/student-list routes, and Student CRUD/restore routes. Collection endpoints accept `page` and `pageSize`.

## JWT authentication

`GET /api/v1/health`, `POST /api/v1/auth/register`, and `POST /api/v1/auth/login` are public. Every Department and Student route requires an access token. Add secure development values to the root `.env`:

```env
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=1h
```

After running migrations and the admin seeder, obtain a classroom token:

```powershell
$loginBody = @{
    email = "admin@nexsales.com"
    password = "Admin@123"
} | ConvertTo-Json

$login = Invoke-RestMethod `
    -Method Post `
    -Uri "http://localhost:3000/api/v1/auth/login" `
    -ContentType "application/json" `
    -Body $loginBody

$headers = @{ Authorization = "Bearer $($login.accessToken)" }
Invoke-RestMethod "http://localhost:3000/api/v1/students" -Headers $headers
```

Registration is the normal way to create users:

```powershell
$registrationBody = @{
    name = "Amit Shah"
    email = "amit@example.com"
    password = "Password@123"
} | ConvertTo-Json

Invoke-RestMethod `
    -Method Post `
    -Uri "http://localhost:3000/api/v1/auth/register" `
    -ContentType "application/json" `
    -Body $registrationBody
```

Registration returns `201 Created`. Email addresses are normalized to lowercase, duplicates return `409 Conflict`, and passwords must contain at least eight characters. The response never contains the password or its hash.

### Roles and authorization

Public registration always creates `role: "user"`, even if the request body contains another role. The classroom admin is created only by the admin seeder.

| Operation                    |          user |   admin |
| ---------------------------- | ------------: | ------: |
| Health, register, login      |        Public |  Public |
| GET Departments and Students |       Allowed | Allowed |
| POST, PUT, DELETE, restore   | 403 Forbidden | Allowed |

Protected write routes execute middleware in this order: `authenticateToken`, `authorizeAdmin`, request validation, controller. A missing or invalid token returns 401; an authenticated user without the admin role returns 403.

The role is stored in the signed JWT. If an administrator changes a user's database role later, an already-issued token retains its old role until it expires. This is acceptable for this training project; token revocation and role-management APIs are intentionally not implemented.

The seeded password is hashed with bcrypt and is only for classroom testing. Never hard-code production credentials, reuse this password, or commit a real JWT secret. JWT payloads are signed but not encrypted, so they contain only the user ID, email, and role. Refresh tokens, logout blacklisting, and role authorization are intentionally outside this lesson.

## Logging

The API uses one shared Winston console logger. Set `LOG_LEVEL=debug` locally and `LOG_LEVEL=info` in production. Winston's priority order is `error`, `warn`, `info`, `http`, `verbose`, `debug`, `silly`; the configured level is a cutoff. For example, `info` includes error, warn, and info, while `debug` additionally includes http, verbose, and debug.

The request middleware logs receipt and completion with a request ID, method, URL, status, and duration. It accepts `X-Request-Id` or generates one and returns it in the response header. Services log meaningful create, update, delete, restore, and rejected business operations. The global error handler logs final request failures. Passwords, authorization headers, cookies, complete bodies, SQL, and personal email values are not logged.

Development output is readable and colorized. Production output is JSON so Docker, Kubernetes, CloudWatch, Azure Monitor, ELK, Datadog, or Grafana Loki can collect console logs. File transports are intentionally not configured.

### Verify logging

```powershell
npm.cmd run install:all
npm.cmd run dev
Invoke-RestMethod http://localhost:3000/api/v1/departments
Invoke-RestMethod http://localhost:3000/api/v1/departments/not-a-uuid
```

A successful list produces `HTTP request received`, debug listing details when enabled, and `HTTP request completed`. Create/update/delete operations add an info business-event log. Invalid requests and expected conflicts use warn; unexpected failures use error.

Troubleshooting:

- `Cannot find module 'winston'`: run `npm.cmd install winston --prefix training-management-api`.
- Missing debug messages: set `LOG_LEVEL=debug` and restart Nodemon.
- Duplicate messages: keep ownership separated between HTTP middleware, services, and the global error handler.
- Missing request IDs: ensure `requestLogger` is registered before centralized routes.
- Requests hanging: every middleware must call `next()` or send a response.
- Unlogged errors: the global error handler must remain last.
- Bad logger import: API files import from `app/configs/logger.js`; the data-model never imports the API logger.
- Undefined database export: the current data-model exports `sequelize`; reinstall the API's local package after changing data-model exports.
- Wrong environment values: keep `.env` at the project root and start through the root npm scripts.
