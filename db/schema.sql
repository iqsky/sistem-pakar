-- =====================================================================
-- Skema basis data: Sistem Pakar Diagnosis Awal Permasalahan Komputer
-- DBMS : SQLite 3
-- File : db/schema.sql  (struktur)  +  db/seed.sql  (data awal)
--
-- Konvensi kode (dipakai juga oleh mesin forward chaining):
--   Gxx = gejala        (fakta dasar yang dipilih pengguna)
--   Fxx = fakta antara  (kesimpulan sementara hasil penalaran)
--   Kxx = kerusakan     (kesimpulan akhir / diagnosis)
--   Rxx = aturan IF-THEN
-- =====================================================================

PRAGMA foreign_keys = ON;

-- Kelompok masalah (Menyala, Performa, Blue Screen, Suhu, Jaringan)
CREATE TABLE IF NOT EXISTS kategori (
  kode    TEXT    PRIMARY KEY,
  nama    TEXT    NOT NULL,
  urutan  INTEGER NOT NULL
);

-- Gejala: fakta dasar yang dialami pengguna
CREATE TABLE IF NOT EXISTS gejala (
  kode          TEXT PRIMARY KEY CHECK (kode GLOB 'G[0-9][0-9]'),
  kategori_kode TEXT NOT NULL REFERENCES kategori(kode),
  nama          TEXT NOT NULL
);

-- Fakta antara: kesimpulan sementara yang bisa menjadi premis aturan lain
-- (inilah yang membuat penalaran berantai / chaining benar-benar terjadi)
CREATE TABLE IF NOT EXISTS fakta (
  kode TEXT PRIMARY KEY CHECK (kode GLOB 'F[0-9][0-9]'),
  nama TEXT NOT NULL
);

-- Kerusakan: kesimpulan akhir (diagnosis)
CREATE TABLE IF NOT EXISTS kerusakan (
  kode          TEXT PRIMARY KEY CHECK (kode GLOB 'K[0-9][0-9]'),
  kategori_kode TEXT NOT NULL REFERENCES kategori(kode),
  nama          TEXT NOT NULL,
  deskripsi     TEXT NOT NULL,
  urgensi       TEXT NOT NULL CHECK (urgensi IN ('rendah', 'sedang', 'tinggi'))
);

-- Aturan: JIKA <semua premis> MAKA <kesimpulan>.
-- kesimpulan_kode berisi Fxx (fakta antara) atau Kxx (kerusakan).
-- cf = Certainty Factor (tingkat keyakinan pakar terhadap aturan, 0 < cf <= 1)
CREATE TABLE IF NOT EXISTS aturan (
  kode            TEXT PRIMARY KEY CHECK (kode GLOB 'R[0-9][0-9]'),
  kesimpulan_kode TEXT NOT NULL CHECK (kesimpulan_kode GLOB '[FK][0-9][0-9]'),
  cf              REAL NOT NULL CHECK (cf > 0 AND cf <= 1),
  keterangan      TEXT
);

-- Premis aturan (relasi aturan <-> gejala/fakta). Semua premis harus terpenuhi (AND).
-- premis_kode berisi Gxx atau Fxx. Integritasnya dicek oleh test/inference.test.js.
CREATE TABLE IF NOT EXISTS aturan_premis (
  aturan_kode TEXT NOT NULL REFERENCES aturan(kode) ON DELETE CASCADE,
  premis_kode TEXT NOT NULL CHECK (premis_kode GLOB '[GF][0-9][0-9]'),
  PRIMARY KEY (aturan_kode, premis_kode)
);
CREATE INDEX IF NOT EXISTS idx_premis_kode ON aturan_premis(premis_kode);

-- Langkah solusi per kerusakan, berurutan
CREATE TABLE IF NOT EXISTS solusi (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  kerusakan_kode TEXT    NOT NULL REFERENCES kerusakan(kode) ON DELETE CASCADE,
  urutan         INTEGER NOT NULL,
  langkah        TEXT    NOT NULL,
  kesulitan      TEXT    NOT NULL CHECK (kesulitan IN ('mudah', 'sedang', 'sulit')),
  UNIQUE (kerusakan_kode, urutan)
);

-- Riwayat diagnosis (satu baris per sesi diagnosis)
CREATE TABLE IF NOT EXISTS riwayat_diagnosis (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  waktu             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  penjelasan        TEXT,
  sumber_penjelasan TEXT NOT NULL DEFAULT 'template' CHECK (sumber_penjelasan IN ('template', 'llm'))
);

-- Gejala yang dipilih pada sebuah sesi
CREATE TABLE IF NOT EXISTS riwayat_gejala (
  riwayat_id  INTEGER NOT NULL REFERENCES riwayat_diagnosis(id) ON DELETE CASCADE,
  gejala_kode TEXT    NOT NULL REFERENCES gejala(kode),
  PRIMARY KEY (riwayat_id, gejala_kode)
);

-- Hasil diagnosis pada sebuah sesi (urutan 1 = dugaan utama)
CREATE TABLE IF NOT EXISTS riwayat_hasil (
  riwayat_id     INTEGER NOT NULL REFERENCES riwayat_diagnosis(id) ON DELETE CASCADE,
  kerusakan_kode TEXT    NOT NULL REFERENCES kerusakan(kode),
  urutan         INTEGER NOT NULL,
  cf             REAL    NOT NULL,
  PRIMARY KEY (riwayat_id, kerusakan_kode)
);
