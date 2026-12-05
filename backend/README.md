# Maramia Backend

Day 1: Express + TypeScript setup, environment validation, CORS allowlist, health endpoint and error handling. No database or frontend changes.

Run from `backend/` with Node.js 22.12+:

```sh
npm install
npm run typecheck
npm test
npm run dev
```

Copy `.env.example` to `.env` if you need custom settings. Default endpoint: `http://localhost:8000/api/health`. CORS controls browser access, not authentication. Do not use real customer data in this development prototype.
