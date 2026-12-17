// Mesin inferensi Forward Chaining (data-driven) dengan Certainty Factor.
// Modul ini murni (tanpa akses database) sehingga mudah diuji dan dijelaskan.
//
// Cara kerja:
//   1. Working memory diisi gejala yang dipilih pengguna.
//   2. Setiap iterasi: cari semua aturan yang SEMUA premisnya sudah ada di working memory
//      dan belum pernah dipicu. Picu semuanya, lalu tambahkan kesimpulannya ke working memory
//      (bisa berupa fakta antara Fxx atau kerusakan Kxx).
//   3. Ulangi sampai tidak ada aturan baru yang terpicu (fixpoint). Setiap aturan hanya
//      dipicu satu kali, jadi proses pasti berhenti.
//   4. Tingkat keyakinan (CF) dihitung dari aturan yang terpicu.

const bulat = (x) => Math.round(x * 1000) / 1000;

/** Gabungan dua CF positif untuk bukti yang sama-sama mendukung: cf1 + cf2 * (1 - cf1) */
export const gabungCF = (a, b) => a + b * (1 - a);

/**
 * @param {string[]} gejalaDipilih  kode gejala (G..)
 * @param {object}   kb             hasil loadKnowledge()
 */
export function forwardChaining(gejalaDipilih, kb) {
  const gejala = [...new Set(gejalaDipilih)];
  const gejalaSet = new Set(gejala);
  const memory = new Set(gejala); // working memory
  const terpicu = new Map(); // kode aturan -> aturan
  const jejak = [];
  const faktaTerbentuk = [];

  const aturanAktif = kb.aturan.filter((r) => r.premis.length > 0);

  let iterasi = 0;
  for (;;) {
    const siap = aturanAktif.filter((r) => !terpicu.has(r.kode) && r.premis.every((p) => memory.has(p)));
    if (siap.length === 0) break;
    iterasi += 1;
    for (const r of siap) {
      terpicu.set(r.kode, r);
      jejak.push({ iterasi, aturan: r.kode, premis: r.premis, kesimpulan: r.kesimpulan, keterangan: r.keterangan });
    }
    // Kesimpulan baru terlihat pada iterasi berikutnya (penalaran berlapis)
    for (const r of siap) {
      if (!memory.has(r.kesimpulan)) {
        memory.add(r.kesimpulan);
        if (r.kesimpulan.startsWith('F')) faktaTerbentuk.push(r.kesimpulan);
      }
    }
  }

  // ---- Certainty Factor: cf(kesimpulan) = gabungan dari  cf_aturan * min(cf premis)
  const aturanTerpicu = [...terpicu.values()];
  const memo = new Map();
  const cfDari = (kode, sedangDihitung = new Set()) => {
    if (gejalaSet.has(kode)) return 1; // gejala yang dikonfirmasi pengguna = pasti
    if (memo.has(kode)) return memo.get(kode);
    if (sedangDihitung.has(kode)) return 0; // pengaman jika ada siklus pada basis pengetahuan
    sedangDihitung.add(kode);
    let cf = 0;
    for (const r of aturanTerpicu) {
      if (r.kesimpulan !== kode) continue;
      const cfPremis = Math.min(...r.premis.map((p) => cfDari(p, sedangDihitung)));
      cf = gabungCF(cf, r.cf * cfPremis);
    }
    sedangDihitung.delete(kode);
    memo.set(kode, cf);
    return cf;
  };

  for (const j of jejak) {
    const aturan = terpicu.get(j.aturan);
    j.cf = aturan.cf;
    j.cf_efektif = bulat(aturan.cf * Math.min(...aturan.premis.map((p) => cfDari(p))));
  }

  // ---- Diagnosis akhir (hanya kesimpulan berkode K)
  const kodeKerusakan = [...new Set(aturanTerpicu.filter((r) => r.kesimpulan.startsWith('K')).map((r) => r.kesimpulan))];
  const diagnosis = kodeKerusakan
    .map((kode) => ({
      kode,
      cf: bulat(cfDari(kode)),
      aturan: aturanTerpicu.filter((r) => r.kesimpulan === kode).map((r) => r.kode),
    }))
    .sort((a, b) => b.cf - a.cf || b.aturan.length - a.aturan.length || a.kode.localeCompare(b.kode));

  // ---- Kandidat: aturan yang belum terpenuhi penuh tetapi sebagian besar premisnya cocok.
  // Ini BUKAN hasil forward chaining, hanya petunjuk gejala apa lagi yang perlu dicek.
  const sudahDidiagnosis = new Set(diagnosis.map((d) => d.kode));
  const terbaikPerKerusakan = new Map();
  for (const r of aturanAktif) {
    if (terpicu.has(r.kode) || !r.kesimpulan.startsWith('K') || sudahDidiagnosis.has(r.kesimpulan)) continue;
    const cocok = r.premis.filter((p) => memory.has(p)).length;
    if (cocok === 0 || cocok / r.premis.length < 0.5) continue;
    const kandidat = {
      kode: r.kesimpulan,
      aturan: r.kode,
      cocok,
      total: r.premis.length,
      kurang: r.premis.filter((p) => !memory.has(p)),
      cf: r.cf,
    };
    const lama = terbaikPerKerusakan.get(r.kesimpulan);
    const lebihBaik =
      !lama || cocok / kandidat.total > lama.cocok / lama.total || (cocok / kandidat.total === lama.cocok / lama.total && r.cf > lama.cf);
    if (lebihBaik) terbaikPerKerusakan.set(r.kesimpulan, kandidat);
  }
  const kandidat = [...terbaikPerKerusakan.values()]
    .sort((a, b) => b.cocok / b.total - a.cocok / a.total || b.cf - a.cf || a.kode.localeCompare(b.kode))
    .slice(0, 3);

  return { gejala, faktaTerbentuk, jejak, diagnosis, kandidat, jumlahIterasi: iterasi };
}

/**
 * Menjalankan forward chaining lalu melengkapi hasilnya dengan nama, deskripsi, dan solusi
 * dari basis pengetahuan, siap dikirim ke antarmuka aplikasi.
 */
export function diagnose(kb, gejalaDipilih) {
  const mentah = forwardChaining(gejalaDipilih, kb);
  const nama = (kode) => kb.nama.get(kode) ?? kode;
  const tipe = (kode) => ({ G: 'gejala', F: 'fakta', K: 'kerusakan' })[kode[0]] ?? 'lain';
  const ref = (kode) => ({ kode, nama: nama(kode), tipe: tipe(kode) });

  return {
    gejala: mentah.gejala.map((kode) => ({ kode, nama: nama(kode) })),
    diagnosis: mentah.diagnosis.map((d) => {
      const k = kb.kerusakanByKode.get(d.kode);
      return {
        kode: d.kode,
        nama: k.nama,
        kategori: kb.kategoriByKode.get(k.kategori_kode)?.nama ?? k.kategori_kode,
        deskripsi: k.deskripsi,
        urgensi: k.urgensi,
        cf: d.cf,
        persen: Math.round(d.cf * 100),
        aturan: d.aturan,
        solusi: kb.solusi.get(d.kode) ?? [],
      };
    }),
    kandidat: mentah.kandidat.map((c) => ({
      kode: c.kode,
      nama: nama(c.kode),
      aturan: c.aturan,
      cocok: c.cocok,
      total: c.total,
      kurang: c.kurang.map((kode) => ref(kode)),
      solusi: kb.solusi.get(c.kode) ?? [],
    })),
    fakta_terbentuk: mentah.faktaTerbentuk.map((kode) => ({ kode, nama: nama(kode) })),
    jejak: mentah.jejak.map((j) => ({
      iterasi: j.iterasi,
      aturan: j.aturan,
      jika: j.premis.map(ref),
      maka: ref(j.kesimpulan),
      cf: j.cf,
      cf_efektif: j.cf_efektif,
      keterangan: j.keterangan,
    })),
    jumlah_iterasi: mentah.jumlahIterasi,
  };
}
