# Sistem Pakar Diagnosis Awal Permasalahan Komputer

Aplikasi web untuk membantu pengguna melakukan diagnosis awal masalah komputer berdasarkan gejala. Sistem menggunakan **Forward Chaining** sebagai metode penalaran dan **Certainty Factor (CF)** untuk menghitung tingkat keyakinan hasil. Aplikasi berjalan mandiri menggunakan Node.js, Express, dan SQLite; tidak membutuhkan n8n, Docker, webhook, atau API AI.

## Fitur

- Pemilihan gejala berdasarkan kategori.
- Penalaran Forward Chaining dari gejala menuju fakta antara dan kesimpulan kerusakan.
- Perhitungan Certainty Factor.
- Penjelasan hasil dan langkah solusi menggunakan template lokal.
- Riwayat diagnosis tersimpan di SQLite.
- Halaman basis pengetahuan untuk melihat aturan IF–THEN.
- Tanya-jawab lanjutan berbasis hasil diagnosis dengan jawaban template.

## Kebutuhan

- Node.js **22.13 atau lebih baru** (proyek menggunakan modul `node:sqlite` bawaan Node.js).
- npm (terpasang bersama Node.js).
- Browser modern.

Tidak perlu memasang atau menjalankan Docker Desktop maupun n8n.

## Cara menjalankan di Windows

1. Ekstrak ZIP proyek ke folder yang mudah ditemukan, misalnya `C:\sistem-pakar-komputer`.
2. Buka folder tersebut. Pastikan file `package.json` terlihat.
3. Klik address bar File Explorer, ketik `cmd`, lalu tekan Enter. CMD akan terbuka langsung di folder proyek.
4. Jalankan perintah berikut satu per satu:

```cmd
npm install
npm start
```

5. Jika berhasil, CMD menampilkan alamat `http://localhost:3000`.
6. Buka alamat tersebut di Chrome atau browser lain.

Biarkan jendela CMD tetap terbuka selama aplikasi digunakan. Untuk menghentikan server, tekan `Ctrl + C` di CMD.

## Cara kerja Forward Chaining

1. Gejala yang dipilih pengguna dimasukkan ke working memory sebagai fakta awal.
2. Mesin memeriksa aturan IF–THEN pada basis pengetahuan.
3. Aturan dijalankan jika seluruh premisnya tersedia dalam working memory dan belum pernah dipicu.
4. Kesimpulan aturan dimasukkan kembali sebagai fakta baru. Kesimpulan antara dapat menjadi premis untuk aturan berikutnya.
5. Mesin mengulang pemeriksaan sampai tidak ada aturan baru yang dapat dijalankan.
6. Jika ditemukan kesimpulan kerusakan, sistem menghitung nilai Certainty Factor dan menampilkan hasil serta solusi.

Rumus yang digunakan pada implementasi ini dijelaskan di `src/inference.js`. Secara ringkas, CF aturan dikombinasikan dengan CF premis terlemah, sedangkan bukti dari beberapa aturan digabungkan menggunakan rumus kombinasi CF.

## Basis pengetahuan

Data awal proyek berisi 5 kategori, 40 gejala, 6 fakta antara, 18 jenis kerusakan, dan 39 aturan. Data awal disimpan pada `db/seed.sql`, sedangkan struktur tabel ada di `db/schema.sql`. Basis pengetahuan dibaca dari SQLite.

Untuk mengembalikan database ke data awal, jalankan:

```cmd
npm run reset-db
```

**Catatan akademik:** aturan dan nilai CF yang tersedia merupakan rancangan awal. Validasi isi aturan, bobot CF, dan solusi dengan teknisi komputer atau pakar terkait sebelum digunakan sebagai dasar kesimpulan penelitian.

## Pengujian

Jalankan seluruh pengujian dengan:

```cmd
npm test
```

## Struktur folder

```text
sistem-pakar-komputer/
├── db/
│   ├── schema.sql       # Struktur database
│   └── seed.sql         # Data gejala, kerusakan, dan aturan awal
├── data/                # Database SQLite dibuat otomatis
├── public/              # HTML, CSS, JavaScript, dan font antarmuka
├── scripts/
│   └── reset-db.js      # Mengembalikan database ke data awal
├── src/
│   ├── app.js           # API Express
│   ├── db.js            # Koneksi dan operasi SQLite
│   ├── explain.js       # Penjelasan dan jawaban template
│   ├── inference.js     # Mesin Forward Chaining + Certainty Factor
│   └── server.js        # Menjalankan server
├── test/                # Pengujian otomatis
├── .env.example         # Contoh konfigurasi port/database
└── package.json
```

## Endpoint utama

| Endpoint | Fungsi |
|---|---|
| `GET /api/health` | Status aplikasi, mesin, dan database |
| `GET /api/gejala` | Daftar gejala berdasarkan kategori |
| `GET /api/kb` | Ringkasan basis pengetahuan dan aturan |
| `POST /api/infer` | Menjalankan inferensi tanpa menyimpan riwayat |
| `POST /api/diagnosa` | Diagnosis, penjelasan, dan simpan riwayat |
| `POST /api/tanya` | Tanya-jawab lokal berdasarkan gejala |
| `GET /api/riwayat` | Daftar riwayat diagnosis |
| `GET /api/riwayat/:id` | Detail riwayat diagnosis |
| `DELETE /api/riwayat` | Menghapus seluruh riwayat |

## Konfigurasi opsional

Salin `.env.example` menjadi `.env` jika ingin mengubah port atau lokasi database. Secara default aplikasi menggunakan port `3000` dan database `data/pakar.db`.

## Batasan penggunaan

Aplikasi ditujukan untuk diagnosis awal dan pembelajaran. Hasilnya bukan pengganti pemeriksaan teknisi profesional. Proyek ini belum dilengkapi autentikasi pengguna dan tidak disarankan langsung dipublikasikan ke internet tanpa pengamanan tambahan.
