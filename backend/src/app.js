import express from 'express';
import { authRouter } from './auth.js';
import { transactionsRouter } from './transactions.js';

export const app = express();

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/auth', authRouter);
app.use('/transactions', transactionsRouter);

// Malformed JSON gets a 400 from express.json(); everything else is a server error.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON' });
  console.error(err);
  res.status(500).json({ error: 'Internal error' });
});
