# Expense Tracker

A personal expense tracker: sign in, record income and expenses, filter by month, and see spending charts.

## Status

- [x] Project structure and Docker database
- [ ] Database schema and migrations
- [ ] Auth endpoints with JWT
- [ ] Transaction CRUD with month filter
- [ ] Tests for auth and transactions
- [ ] React login page and transaction list
- [ ] Monthly spending chart

## Tech stack

Node.js, Express, PostgreSQL, JWT, React

## Structure

- `backend/`: REST API
- `frontend/`: React app

## Run locally

1. Start PostgreSQL:

   ```bash
   cp .env.example .env
   docker compose up -d
   ```

2. Start the API:

   ```bash
   cd backend
   npm install
   npm run dev
   ```

3. Check it works: http://localhost:3000/health should return `{"status":"ok"}`.
