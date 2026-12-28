const fs = require('fs');
const path = require('path');

let dbInstance = null;

function createSqliteConnection(dbPath) {
  try {
    const BetterSqlite3 = require('better-sqlite3');
    const db = new BetterSqlite3(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    return db;
  } catch {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(dbPath);
    db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    return db;
  }
}

function resolveDatabasePath() {
  const configured = process.env.DATABASE_PATH || './data/database.sqlite';
  if (configured === ':memory:') {
    return configured;
  }
  if (path.isAbsolute(configured)) {
    return configured;
  }
  return path.resolve(__dirname, '..', '..', configured);
}

function initDatabase(customPath) {
  const dbPath = customPath || resolveDatabasePath();
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = createSqliteConnection(dbPath);

  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      server_id TEXT NOT NULL,
      nickname TEXT DEFAULT '',
      encrypted_jwt TEXT NOT NULL,
      encrypted_token TEXT,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS overlay_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id INTEGER NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      theme TEXT NOT NULL DEFAULT 'gradient',
      layout TEXT NOT NULL DEFAULT 'compact',
      refresh_interval INTEGER NOT NULL DEFAULT 60,
      show_avatar BOOLEAN NOT NULL DEFAULT 0,
      show_username BOOLEAN NOT NULL DEFAULT 0,
      show_level BOOLEAN NOT NULL DEFAULT 0,
      show_user_id BOOLEAN NOT NULL DEFAULT 0,
      show_current_rank BOOLEAN NOT NULL DEFAULT 1,
      show_highest_rank BOOLEAN NOT NULL DEFAULT 0,
      show_updated_at BOOLEAN NOT NULL DEFAULT 0,
      show_connection_status BOOLEAN NOT NULL DEFAULT 0,
      content_scale INTEGER NOT NULL DEFAULT 200,
      card_padding INTEGER NOT NULL DEFAULT 34,
      element_gap INTEGER NOT NULL DEFAULT 22,
      content_align TEXT NOT NULL DEFAULT 'between',
      show_card BOOLEAN NOT NULL DEFAULT 1,
      bg_color TEXT NOT NULL DEFAULT '#051b16',
      bg_color_secondary TEXT NOT NULL DEFAULT '#064e3b',
      border_color TEXT NOT NULL DEFAULT 'none',
      custom_text TEXT NOT NULL DEFAULT 'W=10 L=100',
      custom_text_font TEXT NOT NULL DEFAULT 'Rajdhani',
      custom_text_color TEXT NOT NULL DEFAULT '#fbbf24',
      custom_text_size INTEGER NOT NULL DEFAULT 70,
      custom_text_position TEXT NOT NULL DEFAULT 'bottom-left',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS profile_cache (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id INTEGER NOT NULL UNIQUE,
      payload TEXT NOT NULL,
      fetched_at DATETIME NOT NULL,
      expires_at DATETIME NOT NULL,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    );
  `);

  // Safe migrations for existing databases
  const columns = db.prepare('PRAGMA table_info(overlay_settings)').all();
  const columnNames = new Set(columns.map((c) => c.name));
  if (!columnNames.has('show_username')) {
    db.exec('ALTER TABLE overlay_settings ADD COLUMN show_username BOOLEAN NOT NULL DEFAULT 1');
  }
  if (!columnNames.has('show_connection_status')) {
    db.exec(
      'ALTER TABLE overlay_settings ADD COLUMN show_connection_status BOOLEAN NOT NULL DEFAULT 1'
    );
  }
  if (!columnNames.has('content_scale')) {
    db.exec('ALTER TABLE overlay_settings ADD COLUMN content_scale INTEGER NOT NULL DEFAULT 135');
  }
  if (!columnNames.has('card_padding')) {
    db.exec('ALTER TABLE overlay_settings ADD COLUMN card_padding INTEGER NOT NULL DEFAULT 28');
  }
  if (!columnNames.has('element_gap')) {
    db.exec('ALTER TABLE overlay_settings ADD COLUMN element_gap INTEGER NOT NULL DEFAULT 20');
  }
  if (!columnNames.has('content_align')) {
    db.exec("ALTER TABLE overlay_settings ADD COLUMN content_align TEXT NOT NULL DEFAULT 'between'");
  }
  if (!columnNames.has('show_card')) {
    db.exec('ALTER TABLE overlay_settings ADD COLUMN show_card BOOLEAN NOT NULL DEFAULT 1');
  }
  if (!columnNames.has('bg_color')) {
    db.exec("ALTER TABLE overlay_settings ADD COLUMN bg_color TEXT NOT NULL DEFAULT '#0d1117'");
  }
  if (!columnNames.has('bg_color_secondary')) {
    db.exec(
      "ALTER TABLE overlay_settings ADD COLUMN bg_color_secondary TEXT NOT NULL DEFAULT '#1e1b4b'"
    );
  }
  if (!columnNames.has('custom_text')) {
    db.exec("ALTER TABLE overlay_settings ADD COLUMN custom_text TEXT NOT NULL DEFAULT ''");
  }
  if (!columnNames.has('custom_text_font')) {
    db.exec(
      "ALTER TABLE overlay_settings ADD COLUMN custom_text_font TEXT NOT NULL DEFAULT 'Rajdhani'"
    );
  }
  if (!columnNames.has('custom_text_color')) {
    db.exec(
      "ALTER TABLE overlay_settings ADD COLUMN custom_text_color TEXT NOT NULL DEFAULT '#f8fafc'"
    );
  }
  if (!columnNames.has('custom_text_size')) {
    db.exec('ALTER TABLE overlay_settings ADD COLUMN custom_text_size INTEGER NOT NULL DEFAULT 28');
  }
  if (!columnNames.has('custom_text_position')) {
    db.exec(
      "ALTER TABLE overlay_settings ADD COLUMN custom_text_position TEXT NOT NULL DEFAULT 'top-center'"
    );
  }
  if (!columnNames.has('border_color')) {
    db.exec("ALTER TABLE overlay_settings ADD COLUMN border_color TEXT NOT NULL DEFAULT 'auto'");
  }

  dbInstance = db;
  return db;
}

function getDb() {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = {
  initDatabase,
  getDb,
  closeDb,
};
