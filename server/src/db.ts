import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { DATA_DIR } from './paths';

const DB_PATH = path.join(DATA_DIR, 'print3d.db');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initializeDatabase(): void {
  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS technologies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      lead_time_days INTEGER NOT NULL DEFAULT 3,
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS materials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      technology_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      color_hex TEXT NOT NULL DEFAULT '#888888',
      price_multiplier REAL NOT NULL DEFAULT 1.0,
      density_g_cm3 REAL NOT NULL DEFAULT 1.24,
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (technology_id) REFERENCES technologies(id)
    );

    CREATE TABLE IF NOT EXISTS pricing_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      technology_id INTEGER NOT NULL UNIQUE,
      base_price REAL NOT NULL DEFAULT 5.0,
      price_per_cm3 REAL NOT NULL DEFAULT 0.05,
      price_per_cm2 REAL NOT NULL DEFAULT 0.01,
      minimum_price REAL NOT NULL DEFAULT 10.0,
      markup_percent REAL NOT NULL DEFAULT 20.0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (technology_id) REFERENCES technologies(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      technology_id INTEGER NOT NULL,
      material_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      volume_cm3 REAL,
      surface_area_cm2 REAL,
      bounding_box_json TEXT,
      quoted_price REAL,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      file_path TEXT,
      original_filename TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (technology_id) REFERENCES technologies(id),
      FOREIGN KEY (material_id) REFERENCES materials(id)
    );
  `);

  // Seed data if tables are empty
  const techCount = (db.prepare('SELECT COUNT(*) as count FROM technologies').get() as { count: number }).count;

  if (techCount === 0) {
    seedDatabase();
  }
}

function seedDatabase(): void {
  const insertTechnology = db.prepare(`
    INSERT INTO technologies (name, description, lead_time_days, enabled)
    VALUES (?, ?, ?, 1)
  `);

  const insertMaterial = db.prepare(`
    INSERT INTO materials (technology_id, name, description, color_hex, price_multiplier, density_g_cm3, enabled)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `);

  const insertPricing = db.prepare(`
    INSERT INTO pricing_rules (technology_id, base_price, price_per_cm3, price_per_cm2, minimum_price, markup_percent)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const seedAll = db.transaction(() => {
    // FDM Technology
    const fdm = insertTechnology.run(
      'FDM',
      'Fused Deposition Modeling — the most common 3D printing technology. Great for prototypes, functional parts, and large prints.',
      3
    );
    const fdmId = fdm.lastInsertRowid as number;

    insertMaterial.run(fdmId, 'PLA', 'Biodegradable, easy to print, available in many colors. Best for decorative and prototype parts.', '#4CAF50', 1.0, 1.24);
    insertMaterial.run(fdmId, 'PETG', 'Stronger and more flexible than PLA. Good chemical resistance. Ideal for functional parts.', '#2196F3', 1.4, 1.27);
    insertMaterial.run(fdmId, 'ABS', 'High strength, impact-resistant, post-processable. Good for engineering applications.', '#FF9800', 1.2, 1.05);
    insertMaterial.run(fdmId, 'TPU', 'Flexible and rubber-like. Perfect for gaskets, grips, and wearable items.', '#9C27B0', 1.8, 1.21);

    insertPricing.run(fdmId, 3.0, 0.05, 0.008, 8.0, 25.0);

    // SLA Technology
    const sla = insertTechnology.run(
      'SLA',
      'Stereolithography — uses UV laser to cure resin. Produces smooth surfaces and fine details. Ideal for miniatures and jewelry.',
      5
    );
    const slaId = sla.lastInsertRowid as number;

    insertMaterial.run(slaId, 'Standard Resin', 'Smooth surface finish with excellent detail reproduction. Great for visual prototypes.', '#F5F5DC', 1.0, 1.18);
    insertMaterial.run(slaId, 'Tough Resin', 'ABS-like properties with high impact resistance. Suitable for functional prototypes.', '#B0BEC5', 1.35, 1.20);
    insertMaterial.run(slaId, 'Flexible Resin', 'Shore 80A hardness. Simulates rubber or soft-touch materials.', '#80CBC4', 1.6, 1.15);
    insertMaterial.run(slaId, 'Castable Resin', 'Burns out cleanly for investment casting. Used in jewelry and dental applications.', '#FFD700', 2.2, 1.10);

    insertPricing.run(slaId, 5.0, 0.15, 0.02, 15.0, 30.0);

    // SLS Technology
    const sls = insertTechnology.run(
      'SLS',
      'Selective Laser Sintering — fuses powder without supports. Excellent for complex geometries and functional parts.',
      7
    );
    const slsId = sls.lastInsertRowid as number;

    insertMaterial.run(slsId, 'Nylon PA12', 'Industry-standard SLS material. Excellent strength, flexibility, and chemical resistance.', '#F0F0F0', 1.0, 1.01);
    insertMaterial.run(slsId, 'Nylon PA12 GB', 'Glass-bead filled PA12. Stiffer and more dimensionally stable than standard PA12.', '#D3D3D3', 1.3, 1.22);
    insertMaterial.run(slsId, 'TPU (SLS)', 'Flexible SLS material. Excellent for complex flexible geometries without supports.', '#FF7043', 1.7, 1.20);

    insertPricing.run(slsId, 8.0, 0.30, 0.03, 25.0, 35.0);
  });

  seedAll();
  console.log('Database seeded successfully.');
}

export default db;
