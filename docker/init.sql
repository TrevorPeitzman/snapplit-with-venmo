-- Initial schema for Docker Compose Postgres
-- This mirrors the Drizzle ORM schema in src/db/schema.ts

CREATE TYPE transaction_status AS ENUM ('active', 'completed', 'cancelled');

CREATE TABLE IF NOT EXISTS transactions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at    TIMESTAMP DEFAULT NOW(),
  image_url     VARCHAR,
  restaurant    VARCHAR,
  total_amount  DECIMAL(10, 2),
  tax           DECIMAL(10, 2) DEFAULT 0,
  tip           DECIMAL(10, 2) DEFAULT 0,
  venmo_handle  VARCHAR,
  status        transaction_status DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS line_items (
  id             SERIAL PRIMARY KEY,
  transaction_id UUID REFERENCES transactions(id),
  description    VARCHAR,
  amount         DECIMAL(10, 2),
  quantity       INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS participants (
  id             SERIAL PRIMARY KEY,
  transaction_id UUID REFERENCES transactions(id),
  name           VARCHAR,
  email          VARCHAR,
  venmo_handle   VARCHAR,
  joined_at      TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS participant_items (
  id             SERIAL PRIMARY KEY,
  participant_id INTEGER REFERENCES participants(id),
  line_item_id   INTEGER REFERENCES line_items(id),
  is_selected    BOOLEAN DEFAULT FALSE
);
