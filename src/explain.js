// Penjelasan hasil diagnosis dan panduan lanjutan berbasis template lokal.
//
// Format teks sengaja sederhana (paragraf, daftar bernomor, **tebal**) agar bisa
// ditampilkan aman oleh antarmuka tanpa library markdown.

const URGENSI_CATATAN = {
  tinggi:
    'Masalah ini tergolong mendesak. Hentikan pemakaian berat dan cadangkan data penting sebelum memperbaiki, agar tidak ada data atau komponen yang ikut rusak.',
  sedang: 'Masalah ini sebaiknya ditangani dalam waktu dekat sebelum berkembang menjadi kerusakan yang lebih besar.',
  rendah: 'Masalah ini umumnya aman dicoba perbaiki sendiri secara bertahap.',
};

const DISCLAIMER =
  'Catatan: ini adalah diagnosis awal berdasarkan gejala yang Anda pilih, bukan pengganti pemeriksaan langsung oleh teknisi. Jika langkah di atas tidak membantu atau Anda ragu membongkar perangkat, bawa ke teknisi.';

/** Penjelasan template untuk hasil diagnose(). */
export function penjelasanTemplate(hasil) {
  const n = hasil.gejala.length;
  const [utama, ...lain] = hasil.diagnosis;
  const bagian = [];

  if (!utama) {
    bagian.push(
      `Dari ${n} gejala yang Anda pilih, belum ada aturan di basis pengetahuan yang terpenuhi sepenuhnya, jadi sistem belum bisa menyimpulkan penyebabnya.`
    );
    if (hasil.kandidat.length > 0) {
      const baris = hasil.kandidat.map((c) => {
        const kurang = c.kurang.map((k) => k.nama).join('; ');
        return `- ${c.nama} (${c.cocok} dari ${c.total} syarat terpenuhi). Cek juga: ${kurang}`;
      });
      bagian.push('Dugaan terdekat yang perlu dicek lebih lanjut:\n' + baris.join('\n'));
    } else {
      bagian.push('Coba tambahkan gejala lain yang Anda alami, misalnya bunyi, lampu indikator, atau pesan error yang muncul.');
    }
    bagian.push(DISCLAIMER);
    return bagian.join('\n\n');
  }

  bagian.push(
    `Dari ${n} gejala yang Anda pilih, kemungkinan terbesar adalah **${utama.nama}** dengan tingkat keyakinan ${utama.persen}%.`
  );
  bagian.push(utama.deskripsi);
  bagian.push(URGENSI_CATATAN[utama.urgensi] ?? '');

  const langkah = utama.solusi.slice(0, 2).map((s, i) => `${i + 1}. ${s.langkah}`);
  if (langkah.length) {
    bagian.push(
      'Dua langkah pertama yang bisa dicoba:\n' + langkah.join('\n') + '\n\nLangkah selengkapnya ada pada kartu diagnosis.'
    );
  }

  if (lain.length > 0) {
    bagian.push(
      'Kemungkinan lain yang juga muncul: ' + lain.map((d) => `${d.nama} (${d.persen}%)`).join(', ') + '.'
    );
  }
  bagian.push(DISCLAIMER);
  return bagian.filter(Boolean).join('\n\n');
}

/** Jawaban tanya-jawab lanjutan berdasarkan hasil diagnosis dan basis pengetahuan. */
export function jawabanTemplate(hasil) {
  const utama = hasil.diagnosis[0];
  if (!utama) {
    return 'Belum ada diagnosis yang memenuhi seluruh aturan. Tambahkan gejala lain yang benar-benar dialami, lalu jalankan diagnosis kembali agar sistem dapat memeriksa kemungkinan penyebabnya.';
  }
  const langkah = utama.solusi.map((s, i) => `${i + 1}. ${s.langkah}`).join('\n');
  return `Berdasarkan hasil Forward Chaining, kemungkinan utama adalah **${utama.nama}** dengan tingkat keyakinan ${utama.persen}%.\n\nLangkah yang disarankan:\n${langkah}\n\nLakukan pemeriksaan secara bertahap. Jika tidak yakin atau perlu membongkar perangkat, mintalah bantuan teknisi.`;
}

