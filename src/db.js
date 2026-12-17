// Akses basis data (SQLite bawaan Node: node:sqlite) dan pemuatan basis pengetahuan.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..');

/**
 * Membuka database. Jika masih kosong, skema dan data awal (db/*.sql) dimuat otomatis.
 * @param {string} file  path file .db, atau ':memory:' untuk pengujian
 */
export function openDatabase(file = process.env.DB_PATH || path.join(ROOT, 'data', 'pakar.db')) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(fs.readFileSync(path.join(ROOT, 'db', 'schema.sql'), 'utf8'));
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM gejala').get();
  if (n === 0) db.exec(fs.readFileSync(path.join(ROOT, 'db', 'seed.sql'), 'utf8'));
  return db;
}

/**
 * Memuat seluruh basis pengetahuan ke memori sebagai objek biasa.
 * Dipanggil per permintaan, sehingga perubahan data di database langsung berlaku
 * tanpa restart server (tabelnya kecil, biayanya diabaikan).
 */
export function loadKnowledge(db) {
  const rows = (sql) => db.prepare(sql).all().map((r) => ({ ...r }));

  const kategori = rows('SELECT kode, nama, urutan FROM kategori ORDER BY urutan');
  const gejala = rows('SELECT kode, kategori_kode, nama FROM gejala ORDER BY kode');
  const fakta = rows('SELECT kode, nama FROM fakta ORDER BY kode');
  const kerusakan = rows(
    'SELECT kode, kategori_kode, nama, deskripsi, urgensi FROM kerusakan ORDER BY kode'
  );

  const premisByRule = new Map();
  for (const p of rows('SELECT aturan_kode, premis_kode FROM aturan_premis ORDER BY aturan_kode, premis_kode')) {
    if (!premisByRule.has(p.aturan_kode)) premisByRule.set(p.aturan_kode, []);
    premisByRule.get(p.aturan_kode).push(p.premis_kode);
  }
  const aturan = rows('SELECT kode, kesimpulan_kode, cf, keterangan FROM aturan ORDER BY kode').map((r) => ({
    kode: r.kode,
    premis: premisByRule.get(r.kode) ?? [],
    kesimpulan: r.kesimpulan_kode,
    cf: r.cf,
    keterangan: r.keterangan ?? '',
  }));

  const solusi = new Map();
  for (const s of rows('SELECT kerusakan_kode, urutan, langkah, kesulitan FROM solusi ORDER BY kerusakan_kode, urutan')) {
    if (!solusi.has(s.kerusakan_kode)) solusi.set(s.kerusakan_kode, []);
    solusi.get(s.kerusakan_kode).push({ urutan: s.urutan, langkah: s.langkah, kesulitan: s.kesulitan });
  }

  // Indeks nama untuk semua kode (G/F/K) agar mudah ditampilkan
  const nama = new Map();
  for (const g of gejala) nama.set(g.kode, g.nama);
  for (const f of fakta) nama.set(f.kode, f.nama);
  for (const k of kerusakan) nama.set(k.kode, k.nama);

  return {
    kategori,
    gejala,
    fakta,
    kerusakan,
    aturan,
    solusi,
    nama,
    gejalaSet: new Set(gejala.map((g) => g.kode)),
    kerusakanByKode: new Map(kerusakan.map((k) => [k.kode, k])),
    kategoriByKode: new Map(kategori.map((k) => [k.kode, k])),
  };
}

// ------------------------------------------------------------------ riwayat

/** Menyimpan satu sesi diagnosis. Mengembalikan id riwayat. */
export function simpanRiwayat(db, { gejala, diagnosis, penjelasan, sumber }) {
  db.exec('BEGIN');
  try {
    const { lastInsertRowid } = db
      .prepare('INSERT INTO riwayat_diagnosis (penjelasan, sumber_penjelasan) VALUES (?, ?)')
      .run(penjelasan ?? null, sumber === 'llm' ? 'llm' : 'template');
    const id = Number(lastInsertRowid);
    const insG = db.prepare('INSERT INTO riwayat_gejala (riwayat_id, gejala_kode) VALUES (?, ?)');
    for (const kode of gejala) insG.run(id, kode);
    const insH = db.prepare(
      'INSERT INTO riwayat_hasil (riwayat_id, kerusakan_kode, urutan, cf) VALUES (?, ?, ?, ?)'
    );
    diagnosis.forEach((d, i) => insH.run(id, d.kode, i + 1, d.cf));
    db.exec('COMMIT');
    return id;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function daftarRiwayat(db, limit = 50) {
  return db
    .prepare(
      `SELECT r.id, r.waktu, r.sumber_penjelasan,
              (SELECT COUNT(*) FROM riwayat_gejala g WHERE g.riwayat_id = r.id) AS jumlah_gejala,
              (SELECT k.nama FROM riwayat_hasil h JOIN kerusakan k ON k.kode = h.kerusakan_kode
                WHERE h.riwayat_id = r.id ORDER BY h.urutan LIMIT 1) AS diagnosis_utama,
              (SELECT h.cf FROM riwayat_hasil h
                WHERE h.riwayat_id = r.id ORDER BY h.urutan LIMIT 1) AS cf_utama
         FROM riwayat_diagnosis r
        ORDER BY r.id DESC
        LIMIT ?`
    )
    .all(limit)
    .map((r) => ({ ...r }));
}

export function ambilRiwayat(db, id) {
  const head = db.prepare('SELECT id, waktu, penjelasan, sumber_penjelasan FROM riwayat_diagnosis WHERE id = ?').get(id);
  if (!head) return null;
  const gejala = db
    .prepare('SELECT gejala_kode FROM riwayat_gejala WHERE riwayat_id = ? ORDER BY gejala_kode')
    .all(id)
    .map((r) => r.gejala_kode);
  return { ...head, gejala };
}

export function hapusSemuaRiwayat(db) {
  db.exec('DELETE FROM riwayat_diagnosis');
}
