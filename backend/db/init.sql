CREATE TABLE users (
  id bigserial PRIMARY KEY,
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE categories (
  id serial PRIMARY KEY,
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('income', 'expense')),
  UNIQUE (name, type)
);

INSERT INTO categories (name, type) VALUES
  ('Lương', 'income'),
  ('Thưởng', 'income'),
  ('Ăn uống', 'expense'),
  ('Di chuyển', 'expense'),
  ('Mua sắm', 'expense'),
  ('Hóa đơn', 'expense');

CREATE TABLE transactions (
  id bigserial PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  category_id int NOT NULL REFERENCES categories (id),
  amount bigint NOT NULL CHECK (amount > 0),
  occurred_on date NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX transactions_user_date_idx ON transactions (user_id, occurred_on);
