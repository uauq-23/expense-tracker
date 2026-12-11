# Expense Tracker

A personal expense tracker: sign in, record income and expenses, filter by month, and see spending charts.

## Status

- [x] Project structure and Docker database
- [x] Database schema and migrations
- [x] Auth endpoints with JWT
- [x] Transaction CRUD with month filter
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

4. Run the tests (the database from step 1 must be running):

   ```bash
   npm test
   ```

## Database

`backend/db/init.sql` creates the tables and seeds the categories. Docker runs it only when the database volume is created for the first time. To rebuild the database from scratch, run `docker compose down -v` and then `docker compose up -d`.

## API

| Method | Path | Body | Auth | Description |
| --- | --- | --- | --- | --- |
| POST | `/auth/register` | `email`, `name`, `password` (min 8) | none | Create an account and return a token |
| POST | `/auth/login` | `email`, `password` | none | Return a token |
| GET | `/auth/me` | none | `Authorization: Bearer <token>` | Return the current user |
| GET | `/transactions?month=YYYY-MM` | none | Bearer token | List your transactions, optionally for one month |
| POST | `/transactions` | `category_id`, `amount` (whole number > 0), `occurred_on` (YYYY-MM-DD), `note` (optional) | Bearer token | Create a transaction |
| PUT | `/transactions/:id` | same as POST | Bearer token | Update your transaction |
| DELETE | `/transactions/:id` | none | Bearer token | Delete your transaction |
| GET | `/health` | none | none | Health check |
