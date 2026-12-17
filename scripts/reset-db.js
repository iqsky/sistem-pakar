// Menghapus database lalu membuatnya ulang dari db/schema.sql dan db/seed.sql.
// Jalankan setelah mengubah seed.sql:  npm run reset-db
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, openDatabase, loadKnowledge } from '../src/db.js';

const file = process.env.DB_PATH || path.join(ROOT, 'data', 'pakar.db');
for (const suffix of ['', '-wal', '-shm']) fs.rmSync(file + suffix, { force: true });

const db = openDatabase(file);
const kb = loadKnowledge(db);
console.log(
  `Database dibuat ulang: ${kb.gejala.length} gejala, ${kb.fakta.length} fakta antara, ` +
    `${kb.kerusakan.length} kerusakan, ${kb.aturan.length} aturan.`
);
