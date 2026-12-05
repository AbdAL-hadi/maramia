# Maramia backend — development prototype

Node.js 22.12+. From the repository root:

```sh
cd backend
npm install
npm run typecheck
npm test
npm run dev
```

Health: http://localhost:8000/api/health
Swagger UI: http://localhost:8000/api/docs
OpenAPI JSON: http://localhost:8000/api/docs/openapi.json

Copy .env.example to .env. Set a random ADMIN_TOKEN (at least 32 characters) locally, never commit it or expose it in a browser. Bootstrap staff using POST /api/admin/staff with Authorization: Bearer <ADMIN_TOKEN> and email, password, role. Staff log in via POST /api/auth/login and use their session token. Public registration always creates a customer. Bootstrap token also permits emergency administrative access; only bootstrap may create or disable staff. Disabling a staff account revokes its sessions.

| Role | Permissions |
|---|---|
| customer | Own orders, reservations, points |
| manager | Menu CRUD, all orders and reservations, analytics, list staff |
| kitchen | List orders and update order status |
| host | List reservations |
| marketing | Analytics summary |

Swagger documents the API routes, schemas, authentication and request examples. Use the Authorize control with a session token. Orders use fils; menu prices use AED. POST /api/orders accepts optional rewardId (cannot combine with promoCode); reward redemption occurs only on creation, not quote. Completed orders award points once, cancelled orders restore redeemed points. Reservation times are Dubai wall-clock minutes; demo table holds apply. Client analytics events are unverified, server-derived counts are separate. Gift cards and payment labels are simulated. Recommendations still use original catalogue rules, not a trained AI model.

## Security and limits

Session tokens are random, hashed in memory and expire after eight hours. Passwords use salted scrypt. API and login rate limits are per process/IP, request bodies limited to 32 KB, CORS allowlisted, security headers applied. Customer ownership is enforced for orders and bookings. Use demo data only: no database, email verification, password reset, real payments, distributed rate limiting, production audit logging or persistence. All state resets on restart; run a single instance. No production deployment.

Frontend integration is intentionally unchanged. Existing Vercel deployment is static and does not host this Express server.

## Verification

Run npm run typecheck and npm test in backend. GitHub Actions runs both on backend changes. Tests cover core flows, ownership, role isolation, menu pricing, points, analytics and documentation. This is a development prototype, not a production security certification.
