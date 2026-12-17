// Aplikasi Express: REST API + file statis antarmuka.
// Dipisah dari server.js agar bisa diuji tanpa membuka port tetap.
import express from 'express';
import path from 'node:path';
import { ROOT, loadKnowledge, simpanRiwayat, daftarRiwayat, ambilRiwayat, hapusSemuaRiwayat } from './db.js';
import { diagnose } from './inference.js';
import { penjelasanTemplate, jawabanTemplate } from './explain.js';

const MAKS_PERTANYAAN = 500;

/**
 * @param {object} opsi
 * @param {import('node:sqlite').DatabaseSync} opsi.db
 */
export function createApp({ db }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '200kb' }));
  app.use(express.static(path.join(ROOT, 'public')));


  // ----------------------------------------------------------------- util
  const ambilKb = () => loadKnowledge(db);

  /** Memvalidasi daftar kode gejala dari klien. Mengembalikan {kode} atau {galat}. */
  function validasiGejala(masukan, kb) {
    if (!Array.isArray(masukan) || masukan.length === 0) return { galat: 'Pilih minimal satu gejala.' };
    if (masukan.length > kb.gejala.length) return { galat: 'Terlalu banyak gejala.' };
    const unik = [...new Set(masukan)];
    const tidakDikenal = unik.filter((k) => typeof k !== 'string' || !kb.gejalaSet.has(k));
    if (tidakDikenal.length > 0) return { galat: `Kode gejala tidak dikenal: ${tidakDikenal.slice(0, 5).join(', ')}` };
    return { kode: unik };
  }

  // ------------------------------------------------------------------ API
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, mesin: 'Forward Chaining', database: 'SQLite', mode: 'lokal' });
  });

  // Daftar gejala dikelompokkan per kategori (untuk formulir pemilihan gejala)
  app.get('/api/gejala', (_req, res) => {
    const kb = ambilKb();
    res.json(
      kb.kategori.map((k) => ({
        kode: k.kode,
        nama: k.nama,
        gejala: kb.gejala.filter((g) => g.kategori_kode === k.kode).map((g) => ({ kode: g.kode, nama: g.nama })),
      }))
    );
  });

  // Seluruh basis pengetahuan dalam bentuk yang mudah dibaca (halaman "Basis Pengetahuan")
  app.get('/api/kb', (_req, res) => {
    const kb = ambilKb();
    const ref = (kode) => ({ kode, nama: kb.nama.get(kode) ?? kode });
    res.json({
      ringkasan: {
        kategori: kb.kategori.length,
        gejala: kb.gejala.length,
        fakta: kb.fakta.length,
        kerusakan: kb.kerusakan.length,
        aturan: kb.aturan.length,
      },
      aturan: kb.aturan.map((r) => ({
        kode: r.kode,
        jika: r.premis.map(ref),
        maka: ref(r.kesimpulan),
        cf: r.cf,
        keterangan: r.keterangan,
      })),
    });
  });

  // Mesin forward chaining saja, tanpa menyimpan riwayat.
  app.post('/api/infer', (req, res) => {
    const kb = ambilKb();
    const v = validasiGejala(req.body?.gejala, kb);
    if (v.galat) return res.status(400).json({ galat: v.galat });
    const hasil = diagnose(kb, v.kode);
    res.json({ ...hasil, penjelasan_template: penjelasanTemplate(hasil) });
  });

  // Diagnosis lengkap dijalankan sepenuhnya di aplikasi: forward chaining, template, dan penyimpanan.
  app.post('/api/diagnosa', (req, res) => {
    const kb = ambilKb();
    const v = validasiGejala(req.body?.gejala, kb);
    if (v.galat) return res.status(400).json({ galat: v.galat });

    const hasil = diagnose(kb, v.kode);
    const penjelasan = penjelasanTemplate(hasil);
    const riwayatId = simpanRiwayat(db, { gejala: v.kode, diagnosis: hasil.diagnosis, penjelasan, sumber: 'template' });
    res.json({
      ...hasil,
      penjelasan,
      sumber_penjelasan: 'template',
      riwayat_id: riwayatId,
      mode: 'lokal',
    });
  });

  // Tanya-jawab lanjutan tentang hasil diagnosis
  app.post('/api/tanya', (req, res) => {
    const kb = ambilKb();
    const v = validasiGejala(req.body?.gejala, kb);
    if (v.galat) return res.status(400).json({ galat: v.galat });
    const pertanyaan = typeof req.body?.pertanyaan === 'string' ? req.body.pertanyaan.trim() : '';
    if (!pertanyaan) return res.status(400).json({ galat: 'Pertanyaan tidak boleh kosong.' });
    if (pertanyaan.length > MAKS_PERTANYAAN) {
      return res.status(400).json({ galat: `Pertanyaan maksimal ${MAKS_PERTANYAAN} karakter.` });
    }


    // Konteks dibangun ulang dari basis pengetahuan, bukan dipercaya dari klien
    const hasil = diagnose(kb, v.kode);

    res.json({ jawaban: jawabanTemplate(hasil), sumber: 'template', mode: 'lokal' });
  });

  // Endpoint penyimpanan riwayat (tersedia untuk kebutuhan integrasi lokal)
  app.post('/api/riwayat', (req, res) => {
    const kb = ambilKb();
    const v = validasiGejala(req.body?.gejala, kb);
    if (v.galat) return res.status(400).json({ galat: v.galat });
    const diagnosis = Array.isArray(req.body?.diagnosis) ? req.body.diagnosis : [];
    const bersih = [];
    for (const d of diagnosis) {
      if (!d || !kb.kerusakanByKode.has(d.kode) || typeof d.cf !== 'number' || d.cf < 0 || d.cf > 1) {
        return res.status(400).json({ galat: 'Data diagnosis tidak valid.' });
      }
      bersih.push({ kode: d.kode, cf: d.cf });
    }
    const penjelasan = typeof req.body?.penjelasan === 'string' ? req.body.penjelasan.slice(0, 10_000) : null;
    const id = simpanRiwayat(db, {
      gejala: v.kode,
      diagnosis: bersih,
      penjelasan,
      sumber: req.body?.sumber_penjelasan,
    });
    res.status(201).json({ id });
  });

  app.get('/api/riwayat', (req, res) => {
    const batas = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 50, 1), 200);
    res.json(daftarRiwayat(db, batas));
  });

  // Detail riwayat: gejala tersimpan dihitung ulang dengan basis pengetahuan saat ini
  app.get('/api/riwayat/:id', (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    const baris = Number.isInteger(id) ? ambilRiwayat(db, id) : null;
    if (!baris) return res.status(404).json({ galat: 'Riwayat tidak ditemukan.' });
    const hasil = diagnose(ambilKb(), baris.gejala);
    res.json({
      ...hasil,
      penjelasan: baris.penjelasan ?? penjelasanTemplate(hasil),
      sumber_penjelasan: baris.penjelasan ? baris.sumber_penjelasan : 'template',
      riwayat_id: baris.id,
      waktu: baris.waktu,
    });
  });

  app.delete('/api/riwayat', (_req, res) => {
    hapusSemuaRiwayat(db);
    res.status(204).end();
  });

  app.use('/api', (_req, res) => res.status(404).json({ galat: 'Endpoint tidak ditemukan.' }));

  // Penanganan galat terakhir: tidak membocorkan detail internal ke klien
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ galat: 'JSON tidak valid.' });
    if (err?.type === 'entity.too.large') return res.status(413).json({ galat: 'Permintaan terlalu besar.' });
    console.error(err);
    res.status(500).json({ galat: 'Terjadi kesalahan pada server.' });
  });

  return app;
}
