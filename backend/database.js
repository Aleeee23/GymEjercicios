const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "gym.db"));

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    correo TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    fecha_registro TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    edad INTEGER,
    altura REAL,
    peso REAL,
    foto_perfil TEXT
  )
`);

const columnas = db
  .prepare("PRAGMA table_info(usuarios)")
  .all()
  .map((columna) => columna.name);

if (!columnas.includes("edad")) {
  db.exec("ALTER TABLE usuarios ADD COLUMN edad INTEGER");
}

if (!columnas.includes("altura")) {
  db.exec("ALTER TABLE usuarios ADD COLUMN altura REAL");
}

if (!columnas.includes("peso")) {
  db.exec("ALTER TABLE usuarios ADD COLUMN peso REAL");
}

if (!columnas.includes("foto_perfil")) {
  db.exec("ALTER TABLE usuarios ADD COLUMN foto_perfil TEXT");
}

db.exec(`
  CREATE TABLE IF NOT EXISTS ejercicios (
    id TEXT NOT NULL,
    usuario_id INTEGER NOT NULL,
    nombre TEXT NOT NULL,
    grupo TEXT NOT NULL,
    series INTEGER NOT NULL CHECK(series > 0),
    repeticiones INTEGER NOT NULL CHECK(repeticiones > 0),
    peso REAL NOT NULL DEFAULT 0 CHECK(peso >= 0),
    fecha TEXT NOT NULL,
    PRIMARY KEY (usuario_id, id),
    FOREIGN KEY (usuario_id)
      REFERENCES usuarios(id)
      ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS sesiones_cardio (
    id TEXT NOT NULL,
    usuario_id INTEGER NOT NULL,
    pasos INTEGER NOT NULL CHECK(pasos >= 0),
    duracion_segundos INTEGER NOT NULL CHECK(duracion_segundos >= 0),
    distancia_metros REAL NOT NULL CHECK(distancia_metros >= 0),
    fecha TEXT NOT NULL,
    PRIMARY KEY (usuario_id, id),
    FOREIGN KEY (usuario_id)
      REFERENCES usuarios(id)
      ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_ejercicios_usuario_fecha
    ON ejercicios(usuario_id, fecha);

  CREATE INDEX IF NOT EXISTS idx_cardio_usuario_fecha
    ON sesiones_cardio(usuario_id, fecha);
`);

module.exports = db;
