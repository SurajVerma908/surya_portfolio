const { DatabaseSync } = require("node:sqlite");
const path = require("path");

const dbPath = path.join(__dirname, "portfolio.db");
const db = new DatabaseSync(dbPath, { readBigInts: false });
db.exec("PRAGMA journal_mode = WAL");

const nativePrepare = db.prepare.bind(db);
db.prepare = (sql) => {
  const statement = nativePrepare(sql);
  const normalizeParams = (params) => params.map((value) => value === undefined ? null : value);
  return {
    get(...params) {
      return statement.get(...normalizeParams(params));
    },
    all(...params) {
      return statement.all(...normalizeParams(params));
    },
    run(...params) {
      return statement.run(...normalizeParams(params));
    },
  };
};

let transactionDepth = 0;
let transactionSequence = 0;
db.transaction = (callback) => (...args) => {
  const isOuterTransaction = transactionDepth === 0;
  const savepoint = `portfolio_tx_${transactionSequence++}`;
  db.exec(isOuterTransaction ? "BEGIN" : `SAVEPOINT ${savepoint}`);
  transactionDepth += 1;
  try {
    const result = callback(...args);
    transactionDepth -= 1;
    db.exec(isOuterTransaction ? "COMMIT" : `RELEASE SAVEPOINT ${savepoint}`);
    return result;
  } catch (error) {
    transactionDepth -= 1;
    db.exec(isOuterTransaction ? "ROLLBACK" : `ROLLBACK TO SAVEPOINT ${savepoint}`);
    if (!isOuterTransaction) db.exec(`RELEASE SAVEPOINT ${savepoint}`);
    throw error;
  }
};

/* =====================================================
   DATABASE TABLES
===================================================== */

db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT UNIQUE NOT NULL,
    value TEXT
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT UNIQUE NOT NULL,
    value TEXT
  )
`);
db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'admin',
    token_version INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    title TEXT,
    subtitle TEXT,
    bio TEXT,
    email TEXT,
    phone TEXT,
    location TEXT,
    address TEXT,
    website TEXT,
    github TEXT,
    linkedin TEXT,
    facebook TEXT,
    instagram TEXT,
    profile_image TEXT,
    walking_video TEXT,
    resume TEXT
  );

  CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT,
    level INTEGER DEFAULT 80,
    icon TEXT
  );

  CREATE TABLE IF NOT EXISTS education (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    degree TEXT NOT NULL,
    institution TEXT NOT NULL,
    year TEXT,
    description TEXT
  );

  CREATE TABLE IF NOT EXISTS experience (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    position TEXT NOT NULL,
    company TEXT NOT NULL,
    start_date TEXT,
    end_date TEXT,
    description TEXT
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    image TEXT,
    technologies TEXT,
    github_url TEXT,
    live_url TEXT,
    featured INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    icon TEXT
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    subject TEXT,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'unread',
    read_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS visitors (
    visitor_id TEXT PRIMARY KEY,
    first_seen DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_seen DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    visit_count INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS social_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    platform TEXT NOT NULL,
    url TEXT NOT NULL,
    icon TEXT
  );

  CREATE TABLE IF NOT EXISTS library_files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    academic_level TEXT NOT NULL DEFAULT '',
    class_name TEXT NOT NULL DEFAULT '',
    subject_name TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT '',
    original_name TEXT NOT NULL,
    stored_name TEXT NOT NULL UNIQUE,
    mime_type TEXT NOT NULL,
    size INTEGER NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS gallery_albums (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    published INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS gallery_media (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    album_id INTEGER NOT NULL REFERENCES gallery_albums(id) ON DELETE CASCADE,
    caption TEXT NOT NULL DEFAULT '',
    original_name TEXT NOT NULL,
    stored_name TEXT NOT NULL UNIQUE,
    mime_type TEXT NOT NULL,
    size INTEGER NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT UNIQUE NOT NULL,
    value TEXT
  );
`);

const libraryFileColumns = db.prepare("PRAGMA table_info(library_files)").all();
const existingLibraryFileColumns = new Set(libraryFileColumns.map((column) => column.name));
if (!existingLibraryFileColumns.has("sort_order")) {
  db.exec("ALTER TABLE library_files ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0");
}
if (!existingLibraryFileColumns.has("class_name")) {
  db.exec("ALTER TABLE library_files ADD COLUMN class_name TEXT NOT NULL DEFAULT ''");
}
if (!existingLibraryFileColumns.has("subject_name")) {
  db.exec("ALTER TABLE library_files ADD COLUMN subject_name TEXT NOT NULL DEFAULT ''");
}
if (!existingLibraryFileColumns.has("academic_level")) {
  db.exec("ALTER TABLE library_files ADD COLUMN academic_level TEXT NOT NULL DEFAULT ''");
}

const galleryAlbumColumns = db.prepare("PRAGMA table_info(gallery_albums)").all();
if (!galleryAlbumColumns.some((column) => column.name === "published")) {
  db.exec("ALTER TABLE gallery_albums ADD COLUMN published INTEGER NOT NULL DEFAULT 1");
}

const adminColumns = db.prepare("PRAGMA table_info(admins)").all();
if (!adminColumns.some((column) => column.name === "token_version")) {
  db.exec("ALTER TABLE admins ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0");
}

const messageColumns = db.prepare("PRAGMA table_info(messages)").all();
if (!messageColumns.some((column) => column.name === "read_at")) {
  db.exec("ALTER TABLE messages ADD COLUMN read_at DATETIME");
}

db.exec(`
  CREATE TRIGGER IF NOT EXISTS messages_record_read_time
  AFTER UPDATE OF status ON messages
  WHEN NEW.status = 'read' AND NEW.read_at IS NULL
  BEGIN
    UPDATE messages
    SET read_at = CURRENT_TIMESTAMP
    WHERE id = NEW.id;
  END;
`);

/* =====================================================
   DATABASE MIGRATIONS
===================================================== */

/*
   Your existing portfolio.db may already have the
   profile table without walking_video.

   SQLite CREATE TABLE IF NOT EXISTS does NOT add a
   new column to an existing table, so we check for it
   and add it when necessary.
*/

const profileColumns = db
  .prepare("PRAGMA table_info(profile)")
  .all();

const existingProfileColumns = new Set(
  profileColumns.map((column) => column.name)
);

const profileColumnsToAdd = [
  ["subtitle", "TEXT"],
  ["address", "TEXT"],
  ["website", "TEXT"],
  ["github", "TEXT"],
  ["linkedin", "TEXT"],
  ["facebook", "TEXT"],
  ["instagram", "TEXT"],
  ["walking_video", "TEXT"],
];

for (const [columnName, columnType] of profileColumnsToAdd) {
  if (!existingProfileColumns.has(columnName)) {
    db.exec(`ALTER TABLE profile ADD COLUMN ${columnName} ${columnType}`);
    console.log(`Database migration: ${columnName} column added to profile.`);
  }
}

const existingProfile = db
  .prepare("SELECT id FROM profile WHERE id = 1")
  .get();

if (!existingProfile) {
  db.prepare(`
    INSERT INTO profile (id, name, title, subtitle, bio)
    VALUES (1, ?, ?, ?, ?)
  `).run(
    "Surya Dev Prasad Kurmi",
    "Computer Teacher & Software Developer",
    "Educator • Developer • Technology Enthusiast",
    "I am a computer teacher and software developer passionate about education, technology and building useful digital solutions."
  );
}

/* =====================================================
   DATABASE READY
===================================================== */

console.log(
  "SQLite database initialized successfully."
);

module.exports = db;
