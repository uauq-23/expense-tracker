import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';
import { pool } from '../src/db.js';

let server;
let base;
const email = `test-${Date.now()}@example.com`;
const password = 'correct-horse';

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      base = `http://localhost:${server.address().port}`;
      resolve();
    });
  });
});

after(async () => {
  await pool.query('DELETE FROM users WHERE email = $1', [email]);
  await pool.end();
  server.close();
});

const post = (path, body) =>
  fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('register creates a user and returns a token', async () => {
  const res = await post('/auth/register', { email: email.toUpperCase(), password, name: 'Tester' });
  assert.equal(res.status, 201);
  const data = await res.json();
  assert.equal(data.user.email, email);
  assert.ok(data.token);
});

test('register rejects a duplicate email', async () => {
  const res = await post('/auth/register', { email, password, name: 'Tester' });
  assert.equal(res.status, 409);
});

test('register rejects a short password', async () => {
  const res = await post('/auth/register', { email: 'short@example.com', password: '123', name: 'X' });
  assert.equal(res.status, 400);
});

test('login rejects a wrong password', async () => {
  const res = await post('/auth/login', { email, password: 'wrong-password' });
  assert.equal(res.status, 401);
});

test('login returns a token that unlocks /auth/me', async () => {
  const login = await post('/auth/login', { email, password });
  assert.equal(login.status, 200);
  const { token } = await login.json();

  const me = await fetch(base + '/auth/me', { headers: { Authorization: `Bearer ${token}` } });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).user.email, email);
});

test('/auth/me rejects a missing or invalid token', async () => {
  assert.equal((await fetch(base + '/auth/me')).status, 401);
  assert.equal((await fetch(base + '/auth/me', { headers: { Authorization: 'Bearer nope' } })).status, 401);
});
