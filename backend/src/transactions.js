import { Router } from 'express';
import { pool } from './db.js';
import { requireAuth } from './auth.js';

export const transactionsRouter = Router();
transactionsRouter.use(requireAuth);

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

// Returns an error message, or null if the body is valid.
function validate(body) {
  if (!Number.isSafeInteger(body.amount) || body.amount <= 0) return 'amount must be a positive whole number';
  if (!Number.isSafeInteger(body.category_id)) return 'category_id must be a whole number';
  if (typeof body.occurred_on !== 'string' || !DATE.test(body.occurred_on)) return 'occurred_on must be YYYY-MM-DD';
  if (body.note != null && (typeof body.note !== 'string' || body.note.length > 500)) return 'note must be text up to 500 characters';
  return null;
}

const COLUMNS = 't.id, t.amount, t.occurred_on, t.note, t.category_id, c.name AS category_name, c.type AS category_type';
const FROM = 'FROM transactions t JOIN categories c ON c.id = t.category_id';

transactionsRouter.get('/', async (req, res, next) => {
  try {
    const month = req.query.month;
    if (month !== undefined && (typeof month !== 'string' || !MONTH.test(month))) {
      return res.status(400).json({ error: 'month must be YYYY-MM' });
    }
    const params = [req.userId];
    let where = 't.user_id = $1';
    if (month) {
      params.push(`${month}-01`);
      where += " AND t.occurred_on >= $2::date AND t.occurred_on < ($2::date + interval '1 month')";
    }
    const { rows } = await pool.query(`SELECT ${COLUMNS} ${FROM} WHERE ${where} ORDER BY t.occurred_on DESC, t.id DESC`, params);
    res.json({ transactions: rows });
  } catch (err) {
    next(err);
  }
});

transactionsRouter.post('/', async (req, res, next) => {
  try {
    const error = validate(req.body ?? {});
    if (error) return res.status(400).json({ error });
    const { amount, category_id, occurred_on, note = null } = req.body;
    const { rows } = await pool.query(
      'INSERT INTO transactions (user_id, category_id, amount, occurred_on, note) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [req.userId, category_id, amount, occurred_on, note],
    );
    const { rows: [created] } = await pool.query(`SELECT ${COLUMNS} ${FROM} WHERE t.id = $1`, [rows[0].id]);
    res.status(201).json({ transaction: created });
  } catch (err) {
    if (err.code === '23503') return res.status(400).json({ error: 'Unknown category_id' });
    next(err);
  }
});

transactionsRouter.put('/:id', async (req, res, next) => {
  try {
    const error = validate(req.body ?? {});
    if (error) return res.status(400).json({ error });
    const { amount, category_id, occurred_on, note = null } = req.body;
    const { rows } = await pool.query(
      'UPDATE transactions SET category_id = $1, amount = $2, occurred_on = $3, note = $4 WHERE id = $5 AND user_id = $6 RETURNING id',
      [category_id, amount, occurred_on, note, req.params.id, req.userId],
    );
    if (!rows[0]) return res.status(404).json({ error: 'Transaction not found' });
    const { rows: [updated] } = await pool.query(`SELECT ${COLUMNS} ${FROM} WHERE t.id = $1`, [rows[0].id]);
    res.json({ transaction: updated });
  } catch (err) {
    if (err.code === '23503') return res.status(400).json({ error: 'Unknown category_id' });
    next(err);
  }
});

transactionsRouter.delete('/:id', async (req, res, next) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM transactions WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (!rowCount) return res.status(404).json({ error: 'Transaction not found' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});
