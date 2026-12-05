# Maramia Backend

Day 1: Express + TypeScript, environment validation, CORS allowlist, health endpoint and error handling.
Day 2: read-only catalogue API, repository interface and bilingual filtering. The existing frontend catalogue and filter functions are reused as the single source of truth. No database or frontend changes. Keep the entire repository when deploying the backend.

Run from `backend/` with Node.js 22.12+:

```sh
npm install
npm run typecheck
npm test
npm run dev
```

Copy .env.example to .env if you need custom settings. Default port 8000.

| Method | Path | Purpose |
|---|---|---|
| GET | /api/health | Health check |
| GET | /api/menu | List available menu items |
| GET | /api/menu/categories | Bilingual categories |
| GET | /api/menu/:id | Dish detail |

List supports category (all or a category ID), search (Arabic/English), vegetarian (true/false), and sort (menu/price-asc/price-desc). Returns {items,total}. Invalid queries return 400; unknown or unavailable dish IDs return 404. Prices remain provisional AED prices from the existing catalogue. Image fields remain existing image keys, not URLs.

Menu write operations are deferred until admin authorization. CORS is not authentication. Do not use real customer data in this development prototype. The backend is not deployed by the existing static Vercel configuration.
