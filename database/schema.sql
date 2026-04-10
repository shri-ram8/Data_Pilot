-- ─────────────────────────────────────────────
-- Data Pilot — Supabase PostgreSQL Schema
-- ─────────────────────────────────────────────
--
-- AUTHENTICATION: JWT (JSON Web Tokens)
-- • No token table needed — JWT is stateless
-- • User logs in → Flask generates JWT token
-- • Token stored in browser localStorage
-- • Every API request sends token in header:
--   Authorization: Bearer <token>
-- • Flask validates token on every request
-- • Token expires after 24 hours
--
-- ─────────────────────────────────────────────

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id          SERIAL PRIMARY KEY,
    username    VARCHAR(80)  UNIQUE NOT NULL,
    email       VARCHAR(120) UNIQUE NOT NULL,
    password    VARCHAR(255) NOT NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Datasets table
CREATE TABLE IF NOT EXISTS datasets (
    id             SERIAL PRIMARY KEY,
    user_id        INTEGER REFERENCES users(id) ON DELETE CASCADE,
    filename       VARCHAR(255) NOT NULL,
    stored_name    VARCHAR(255) NOT NULL,
    file_path      VARCHAR(500) NOT NULL,
    row_count      INTEGER,
    column_count   INTEGER,
    columns_meta   JSONB,
    uploaded_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Chat history table
CREATE TABLE IF NOT EXISTS chat_history (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
    dataset_id  INTEGER REFERENCES datasets(id) ON DELETE CASCADE,
    question    TEXT NOT NULL,
    answer      TEXT NOT NULL,
    chart_data  TEXT,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_datasets_user ON datasets(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_dataset  ON chat_history(dataset_id);
CREATE INDEX IF NOT EXISTS idx_chat_user     ON chat_history(user_id);