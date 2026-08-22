import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const uploadsDir = path.join(dataDir, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const db = new Database(path.join(dataDir, 'cavfoxy.db'));
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  monthly_fixed_costs REAL NOT NULL DEFAULT 0,
  desired_salary REAL NOT NULL DEFAULT 0,
  monthly_hours REAL NOT NULL DEFAULT 100,
  experience_mult REAL NOT NULL DEFAULT 1.0,
  retouch_pct REAL NOT NULL DEFAULT 5,
  onboarded INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS channels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  fee_pct REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('ml','unidade','kit')),
  purchase_price REAL NOT NULL,
  purchase_ml REAL,     -- ml do frasco (categoria ml)
  purchase_units REAL,  -- unidades do pacote (categoria unidade)
  archived INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  photo TEXT,                          -- nome do arquivo em data/uploads
  sessions REAL NOT NULL DEFAULT 1,
  prep_min REAL NOT NULL DEFAULT 40,
  exec_min REAL NOT NULL DEFAULT 120,
  finish_min REAL NOT NULL DEFAULT 20,
  art_hours REAL NOT NULL DEFAULT 1,
  autoral INTEGER NOT NULL DEFAULT 1,
  style_mult REAL NOT NULL DEFAULT 1.0,
  region_mult REAL NOT NULL DEFAULT 1.0,
  margin_pct REAL NOT NULL DEFAULT 30,
  package_discount_pct REAL NOT NULL DEFAULT 10,
  channel_id INTEGER REFERENCES channels(id),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS project_materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  material_id INTEGER NOT NULL REFERENCES materials(id),
  ml REAL,   -- categoria ml
  qty REAL   -- categorias unidade e kit
);
`);

const hasChannels = db.prepare('SELECT COUNT(*) as c FROM channels').get() as { c: number };
if (hasChannels.c === 0) {
  const insCh = db.prepare('INSERT INTO channels (name, fee_pct) VALUES (?, ?)');
  const channels: [string, number][] = [
    ['Pix / dinheiro', 0],
    ['Cartão débito', 2],
    ['Cartão crédito à vista', 4.5],
    ['Crédito parcelado 3x', 7],
    ['Crédito parcelado 6x', 10],
    ['Crédito parcelado 12x', 14]
  ];
  for (const c of channels) insCh.run(c[0], c[1]);
}

const hasMaterials = db.prepare('SELECT COUNT(*) as c FROM materials').get() as { c: number };
if (hasMaterials.c === 0) {
  const ins = db.prepare(
    'INSERT INTO materials (name, category, purchase_price, purchase_ml, purchase_units) VALUES (?, ?, ?, ?, ?)'
  );
  // Preços médios de mercado BR (2026) — edite conforme suas notas de compra
  const seed: [string, string, number, number | null, number | null][] = [
    // Por ml: preço do frasco, ml do frasco
    ['Tinta preta (Electric Ink 30ml)', 'ml', 80.0, 30, null],
    ['Tinta colorida (30ml)', 'ml', 90.0, 30, null],
    ['Diluente (30ml)', 'ml', 40.0, 30, null],
    // Por unidade: preço do pacote, quantidade
    ['Cartucho agulha RL (traço) — cx 20', 'unidade', 130.0, null, 20],
    ['Cartucho agulha RS/MG (sombra) — cx 20', 'unidade', 140.0, null, 20],
    ['Luvas nitrílicas — cx 100 (50 pares)', 'unidade', 45.0, null, 50],
    ['Batoque — pct 100', 'unidade', 15.0, null, 100],
    ['Folha de stencil (hectográfica) — pct 10', 'unidade', 25.0, null, 10],
    ['Lâmina de barbear — pct 10', 'unidade', 12.0, null, 10],
    ['Vaselina sachê — pct 100', 'unidade', 30.0, null, 100],
    ['Filme protetor de segunda pele (por aplicação)', 'unidade', 90.0, null, 15],
    // Kit por sessão: custo fixo (biossegurança e descartáveis agrupados)
    ['Kit biossegurança da sessão (filme, barreiras, papel, descarte)', 'kit', 25.0, null, null]
  ];
  for (const m of seed) ins.run(...m);
}

const hasProfile = db.prepare('SELECT COUNT(*) as c FROM profile').get() as { c: number };
if (hasProfile.c === 0) {
  db.prepare('INSERT INTO profile (id, monthly_fixed_costs, desired_salary, monthly_hours, experience_mult, retouch_pct, onboarded) VALUES (1, 0, 0, 100, 1.0, 5, 0)').run();
}

export default db;
