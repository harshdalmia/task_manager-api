const { Database } = require("node-sqlite3-wasm");
const fs = require("fs");
const path = require("path");

let db;

function initSchema(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL,
      email       TEXT    NOT NULL UNIQUE,
      password    TEXT    NOT NULL,
      role        TEXT    NOT NULL DEFAULT 'viewer' CHECK(role IN ('viewer', 'analyst', 'admin')),
      status      TEXT    NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
      created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
      deleted_at  TEXT    DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS financial_records (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
      type         TEXT    NOT NULL CHECK(type IN ('income', 'expense')),
      category     TEXT    NOT NULL,
      record_date  TEXT    NOT NULL,
      notes        TEXT    DEFAULT '',
      created_by   INTEGER NOT NULL REFERENCES users(id),
      updated_by   INTEGER REFERENCES users(id),
      created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at   TEXT    NOT NULL DEFAULT (datetime('now')),
      deleted_at   TEXT    DEFAULT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_users_email          ON users(email);
    CREATE INDEX IF NOT EXISTS idx_users_role           ON users(role);
    CREATE INDEX IF NOT EXISTS idx_users_status         ON users(status);
    CREATE INDEX IF NOT EXISTS idx_users_deleted        ON users(deleted_at);
    CREATE INDEX IF NOT EXISTS idx_records_type         ON financial_records(type);
    CREATE INDEX IF NOT EXISTS idx_records_category     ON financial_records(category);
    CREATE INDEX IF NOT EXISTS idx_records_record_date  ON financial_records(record_date);
    CREATE INDEX IF NOT EXISTS idx_records_deleted      ON financial_records(deleted_at);
    CREATE INDEX IF NOT EXISTS idx_records_created_by   ON financial_records(created_by);
  `);
}

function getDb() {
  if (db) return db;

  const dbPath =
    process.env.DB_PATH ||
    path.join(__dirname, "../../data/finance-dashboard.db");

  const directory = path.dirname(dbPath);
  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
  }

  db = new Database(dbPath);
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA foreign_keys = ON");
  initSchema(db);

  return db;
}

function resetDb() {
  if (!db) return;

  db.exec(`
    DELETE FROM financial_records;
    DELETE FROM users;
    DELETE FROM sqlite_sequence WHERE name IN ('financial_records', 'users');
  `);
}

function useTestDb() {
  db = new Database(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  initSchema(db);
  return db;
}

module.exports = { getDb, resetDb, useTestDb };
