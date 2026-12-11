import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';
import { pool } from '../src/db.js';

let server;
let base;
let token;
let userId;
const email = `tx-${Date.now()}@example.com`;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      base = `http://localhost:${server.address().port}`;
      resolve();
    });
  });
  const res = await fetch(base + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'correct-horse', name: 'Tx Tester' }),
  });
  const data = await res.json();
  token = data.token;
  userId = data.user.id;
});

after(async () => {
  await pool.query('DELETE FROM users WHERE email = $1 OR email = $2', [email, `other-${email}`]);
  await pool.end();
  server.close();
});

const call = (method, path, body) =>
  fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const valid = { category_id: 3, amount: 50000, occurred_on: '2026-12-05', note: 'pho' };

test('create then list shows the transaction with its category', async () => {
  const created = await call('POST', '/transactions', valid);
  assert.equal(created.status, 201);
  const { transaction } = await created.json();
  assert.equal(transaction.category_type, 'expense');

  const list = await (await call('GET', '/transactions')).json();
  assert.ok(list.transactions.some((t) => t.id === transaction.id));
});

test('create rejects bad amounts, dates and categories', async () => {
  assert.equal((await call('POST', '/transactions', { ...valid, amount: 0 })).status, 400);
  assert.equal((await call('POST', '/transactions', { ...valid, amount: 12.5 })).status, 400);
  assert.equal((await call('POST', '/transactions', { ...valid, occurred_on: '05/12/2026' })).status, 400);
  assert.equal((await call('POST', '/transactions', { ...valid, category_id: 99999 })).status, 400);
});

test('list filters by month', async () => {
  await call('POST', '/transactions', { ...valid, occurred_on: '2026-11-30', note: 'november' });
  const dec = await (await call('GET', '/transactions?month=2026-12')).json();
  assert.ok(dec.transactions.every((t) => t.occurred_on.startsWith('2026-12')));
  const nov = await (await call('GET', '/transactions?month=2026-11')).json();
  assert.ok(nov.transactions.some((t) => t.note === 'november'));
  assert.equal((await call('GET', '/transactions?month=2026-13')).status, 400);
});

test('update changes a transaction and returns it', async () => {
  const { transaction } = await (await call('POST', '/transactions', valid)).json();
  const res = await call('PUT', `/transactions/${transaction.id}`, { ...valid, amount: 99000, note: 'bun' });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).transaction.amount, 99000);
});

test('delete removes a transaction and a second delete returns 404', async () => {
  const { transaction } = await (await call('POST', '/transactions', valid)).json();
  assert.equal((await call('DELETE', `/transactions/${transaction.id}`)).status, 204);
  assert.equal((await call('DELETE', `/transactions/${transaction.id}`)).status, 404);
});

test('transactions require a login', async () => {
  const res = await fetch(base + '/transactions');
  assert.equal(res.status, 401);
});

test("a user cannot update or delete another user's transaction", async () => {
  const other = await pool.query(
    "INSERT INTO users (email, password_hash, name) VALUES ($1, 'x', 'Other') RETURNING id",
    [`other-${email}`],
  );
  const { rows: [tx] } = await pool.query(
    'INSERT INTO transactions (user_id, category_id, amount, occurred_on) VALUES ($1, 3, 1000, $2) RETURNING id',
    [other.rows[0].id, '2026-12-01'],
  );
  assert.equal((await call('PUT', `/transactions/${tx.id}`, valid)).status, 404);
  assert.equal((await call('DELETE', `/transactions/${tx.id}`)).status, 404);
  assert.ok(userId);
});
