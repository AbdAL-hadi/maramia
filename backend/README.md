# Maramia backend — development prototype

Node.js 22.12+; run in backend:
```sh
npm install
npm run typecheck
npm test
npm run dev
```
Copy .env.example to .env if needed. Default port 8000. Set ADMIN_TOKEN to a random secret of at least 32 characters for admin requests; never expose it in the frontend. Use Authorization: Bearer <token>. No database, real payments or real customer information. Orders and bookings use random UUIDs as demo capability references; keep them private. Accounts and sessions are not yet linked to orders or bookings. All records disappear on restart; one process only. Do not deploy this as a production system.

| Method | Route |
|---|---|
| GET | /api/health |
| GET | /api/menu, /api/menu/categories, /api/menu/:id |
| POST | /api/orders/quote, /api/orders |
| GET | /api/orders/:id, /api/orders (admin) |
| PATCH | /api/orders/:id/status (admin), /api/orders/:id/cancel |
| GET | /api/tables, /api/tables/availability?date=YYYY-MM-DD&time=720&guests=2 |
| POST | /api/reservations |
| GET | /api/reservations/:id, /api/reservations (admin) |
| PATCH, DELETE | /api/reservations/:id |
| POST | /api/auth/register, /api/auth/login, /api/auth/logout |
| GET | /api/auth/me |
| GET | /api/loyalty/rewards |
| POST | /api/recommendations, /api/gift-cards, /api/analytics/events |
| GET | /api/analytics/summary (admin) |

Menu filters: category, search, vegetarian, sort. Order example: {"items":[{"itemId":"hummus","quantity":2}],"fulfillment":{"mode":"pickup","slot":"earliest"}}. All order amounts are fils. Reservation example: {"date":"YYYY-MM-DD","time":720,"guests":2,"tableId":"T01"}. Times are Dubai wall-clock minutes; existing demo holds apply. Gift cards are mock references only. Analytics counts are unverified client events. Loyalty ledger and redemption are not implemented. Menu writes deferred pending admin integration.

## Frontend
From the repository root, set VITE_API_URL=http://localhost:8000 in .env.local and run npm run dev. MenuPage fetches the catalogue and falls back to the original local catalogue if unavailable. Other pages still use browser-local flows; they must be migrated separately. Without VITE_API_URL the original frontend behavior is preserved. Existing Vercel static deployment does not host Express.

## Verification
Tests are included but must be run before release. Root frontend: npm ci && npm run build. Backend: commands above. No database migration yet.
