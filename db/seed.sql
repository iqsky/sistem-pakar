-- =====================================================================
-- Data awal basis pengetahuan
-- 5 kategori | 40 gejala | 6 fakta antara | 18 kerusakan | 39 aturan
--
-- CATATAN UNTUK PEMBUAT BASIS PENGETAHUAN:
-- Nilai cf (Certainty Factor) dan isi aturan di bawah adalah rancangan awal
-- berdasarkan pengetahuan umum perawatan komputer. Sebelum dipakai sebagai
-- bahan laporan, mohon divalidasi oleh teknisi atau dosen pembimbing.
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------- kategori
INSERT INTO kategori (kode, nama, urutan) VALUES
  ('POWER',    'Menyala & Booting',    1),
  ('PERFORMA', 'Performa Lambat',      2),
  ('BSOD',     'Blue Screen & Restart', 3),
  ('SUHU',     'Panas Berlebih',       4),
  ('JARINGAN', 'Jaringan & Internet',  5);

-- ------------------------------------------------------------------ gejala
INSERT INTO gejala (kode, kategori_kode, nama) VALUES
  -- Menyala & Booting
  ('G01', 'POWER', 'Komputer tidak merespons sama sekali saat tombol power ditekan'),
  ('G02', 'POWER', 'Tidak ada lampu indikator yang menyala'),
  ('G03', 'POWER', 'Tidak terdengar putaran kipas sama sekali saat tombol power ditekan'),
  ('G04', 'POWER', 'Komputer menyala beberapa detik lalu mati sendiri'),
  ('G05', 'POWER', 'Terdengar bunyi beep berulang saat komputer dinyalakan'),
  ('G06', 'POWER', 'Lampu dan kipas menyala, tetapi layar tidak menampilkan apa pun'),
  ('G07', 'POWER', 'Muncul pesan "No bootable device" atau "Operating System not found"'),
  ('G08', 'POWER', 'Tercium bau gosong atau terdengar bunyi letupan dari casing/adaptor'),
  ('G09', 'POWER', 'Kabel power, stopkontak, dan charger/adaptor sudah dicek dan normal'),
  ('G10', 'POWER', 'Kabel monitor sudah dicek dan monitor lain dicoba, hasilnya tetap sama'),
  -- Performa
  ('G11', 'PERFORMA', 'Komputer terasa lambat saat dipakai sehari-hari'),
  ('G12', 'PERFORMA', 'Proses booting sangat lama (lebih dari 2 menit)'),
  ('G13', 'PERFORMA', 'Ruang penyimpanan drive C: hampir penuh (sisa kurang dari 10%)'),
  ('G14', 'PERFORMA', 'Penggunaan disk 100% terus-menerus di Task Manager'),
  ('G15', 'PERFORMA', 'Penggunaan RAM selalu tinggi (di atas 85%) meski hanya membuka sedikit aplikasi'),
  ('G16', 'PERFORMA', 'Aplikasi sering hang atau "Not Responding"'),
  ('G17', 'PERFORMA', 'Muncul iklan/pop-up atau program tidak dikenal berjalan sendiri'),
  ('G18', 'PERFORMA', 'Terdengar bunyi klik atau gesekan dari harddisk'),
  ('G19', 'PERFORMA', 'Ada file yang tiba-tiba hilang atau rusak (corrupt)'),
  -- Blue Screen & Restart
  ('G20', 'BSOD', 'Layar biru (Blue Screen/BSOD) muncul saat komputer digunakan'),
  ('G21', 'BSOD', 'Layar biru mulai muncul setelah instal driver atau Windows Update'),
  ('G22', 'BSOD', 'Layar biru disertai pesan terkait memori (mis. MEMORY_MANAGEMENT, PAGE_FAULT)'),
  ('G23', 'BSOD', 'Layar biru disertai pesan terkait disk/boot (mis. INACCESSIBLE_BOOT_DEVICE)'),
  ('G24', 'BSOD', 'Layar biru muncul acak saat menjalankan game atau aplikasi berat'),
  ('G25', 'BSOD', 'Komputer restart sendiri secara tiba-tiba tanpa peringatan'),
  -- Panas Berlebih
  ('G26', 'SUHU', 'Komputer cepat panas atau bodi terasa sangat panas'),
  ('G27', 'SUHU', 'Kipas berbunyi sangat bising atau berputar kencang terus-menerus'),
  ('G28', 'SUHU', 'Komputer melambat drastis atau mati sendiri saat suhu tinggi'),
  ('G29', 'SUHU', 'Lubang ventilasi berdebu atau tertutup'),
  ('G30', 'SUHU', 'Kipas berputar sangat lemah atau berhenti padahal komputer menyala'),
  ('G31', 'SUHU', 'Komputer dipakai lebih dari 2-3 tahun tanpa servis atau ganti thermal paste'),
  -- Jaringan & Internet
  ('G32', 'JARINGAN', 'Semua perangkat (termasuk HP) tidak bisa terhubung ke internet'),
  ('G33', 'JARINGAN', 'Lampu internet/LOS pada modem atau router berwarna merah atau mati'),
  ('G34', 'JARINGAN', 'Hanya komputer ini yang tidak bisa internet, perangkat lain normal'),
  ('G35', 'JARINGAN', 'Wi-Fi tidak terdeteksi atau ikon Wi-Fi hilang di komputer'),
  ('G36', 'JARINGAN', 'Terhubung ke Wi-Fi tetapi muncul tulisan "No Internet"'),
  ('G37', 'JARINGAN', 'Kabel LAN terpasang tetapi lampu di port LAN tidak menyala'),
  ('G38', 'JARINGAN', 'Koneksi sering putus-putus atau sinyal Wi-Fi lemah'),
  ('G39', 'JARINGAN', 'Beberapa situs gagal dibuka, tetapi aplikasi lain tetap online'),
  ('G40', 'JARINGAN', 'Posisi komputer jauh dari router atau terhalang dinding tebal');

-- ------------------------------------------------------------ fakta antara
INSERT INTO fakta (kode, nama) VALUES
  ('F01', 'Masalah ada di dalam unit komputer, bukan di sumber listrik eksternal'),
  ('F02', 'Komputer mengalami overheating (suhu berlebih)'),
  ('F03', 'Penyimpanan menjadi hambatan utama performa (disk sibuk dan booting lambat)'),
  ('F04', 'Masalah koneksi berasal dari luar komputer (modem/ISP)'),
  ('F05', 'Masalah koneksi berasal dari komputer ini'),
  ('F06', 'Unit komputer hidup tetapi tidak mengirim tampilan (bukan salah monitor/kabel)');

-- --------------------------------------------------------------- kerusakan
INSERT INTO kerusakan (kode, kategori_kode, nama, deskripsi, urgensi) VALUES
  ('K01', 'POWER', 'Power Supply (PSU) atau adaptor bermasalah',
   'Catu daya pada PC atau adaptor/charger pada laptop gagal mengalirkan daya yang stabil ke komponen. Akibatnya komputer tidak menyala, mati mendadak, atau restart sendiri saat beban berat.',
   'tinggi'),
  ('K02', 'POWER', 'RAM longgar, kotor, atau rusak',
   'Modul RAM tidak terpasang sempurna, kontaknya kotor, atau modulnya rusak. Gejalanya layar kosong disertai bunyi beep, atau crash dengan pesan error terkait memori.',
   'sedang'),
  ('K03', 'POWER', 'Kartu grafis atau jalur tampilan bermasalah',
   'Kartu grafis, slotnya, atau jalur ke monitor bermasalah sehingga layar tetap kosong walaupun komputer sudah hidup.',
   'sedang'),
  ('K04', 'POWER', 'Sistem operasi korup atau disk/boot error',
   'File sistem Windows rusak, atau komputer tidak menemukan drive untuk booting (urutan boot salah, kabel/penyimpanan bermasalah, atau OS korup). Ada risiko data tidak bisa diakses.',
   'tinggi'),
  ('K05', 'SUHU', 'Ventilasi dan heatsink tersumbat debu',
   'Debu menumpuk pada heatsink, kipas, dan lubang ventilasi sehingga aliran udara terhambat dan panas terperangkap di dalam casing.',
   'sedang'),
  ('K06', 'SUHU', 'Kipas pendingin rusak',
   'Kipas pendingin berputar lemah atau berhenti karena bearing aus, konektor terlepas, atau macet oleh debu. Prosesor dan komponen lain bisa rusak jika terus dipaksa bekerja.',
   'tinggi'),
  ('K07', 'SUHU', 'Thermal paste mengering',
   'Pasta termal antara prosesor/GPU dan heatsink sudah mengering sehingga perpindahan panas tidak efektif, terutama pada perangkat yang sudah lama dipakai.',
   'sedang'),
  ('K08', 'PERFORMA', 'Penyimpanan (drive C:) hampir penuh',
   'Drive C: hampir penuh sehingga Windows kekurangan ruang untuk file sementara dan virtual memory. Akibatnya sistem terasa lambat dan booting lama.',
   'rendah'),
  ('K09', 'PERFORMA', 'Harddisk atau SSD mulai rusak',
   'Drive penyimpanan mengalami bad sector atau kerusakan fisik. Ditandai disk sibuk 100%, bunyi klik, atau file corrupt. Ada risiko kehilangan data.',
   'tinggi'),
  ('K10', 'PERFORMA', 'Kapasitas RAM tidak mencukupi',
   'RAM tidak cukup untuk aplikasi yang berjalan sehingga sistem memakai virtual memory di disk yang jauh lebih lambat.',
   'rendah'),
  ('K11', 'PERFORMA', 'Malware atau adware',
   'Program berbahaya atau adware berjalan di latar belakang, menghabiskan sumber daya, dan menampilkan iklan atau pop-up yang tidak diinginkan.',
   'sedang'),
  ('K12', 'BSOD', 'Driver atau update tidak kompatibel',
   'Driver baru atau pembaruan Windows yang tidak kompatibel dengan perangkat keras menyebabkan sistem crash dan menampilkan layar biru.',
   'sedang'),
  ('K13', 'BSOD', 'Komponen overheat memicu layar biru',
   'Suhu CPU/GPU melewati batas aman sehingga sistem sengaja crash untuk melindungi komponen.',
   'tinggi'),
  ('K14', 'JARINGAN', 'Gangguan modem, router, atau ISP',
   'Modem, router, atau penyedia layanan internet (ISP) bermasalah sehingga semua perangkat tidak mendapat internet.',
   'rendah'),
  ('K15', 'JARINGAN', 'Adapter Wi-Fi nonaktif atau driver jaringan bermasalah',
   'Adapter Wi-Fi dimatikan, mode pesawat menyala, atau driver jaringan di komputer ini bermasalah sehingga Wi-Fi tidak terdeteksi.',
   'rendah'),
  ('K16', 'JARINGAN', 'Kabel LAN atau port LAN bermasalah',
   'Kabel LAN rusak/longgar atau port LAN pada komputer atau router tidak berfungsi sehingga koneksi kabel tidak terbentuk.',
   'rendah'),
  ('K17', 'JARINGAN', 'Konfigurasi IP/DNS bermasalah',
   'Pengaturan IP, DNS, atau cache jaringan di komputer keliru sehingga komputer terhubung ke jaringan tetapi tidak bisa membuka situs.',
   'rendah'),
  ('K18', 'JARINGAN', 'Sinyal Wi-Fi lemah atau terhalang',
   'Sinyal Wi-Fi melemah karena jarak, dinding tebal, atau interferensi sehingga koneksi putus-putus.',
   'rendah');

-- ------------------------------------------------------------------ aturan
INSERT INTO aturan (kode, kesimpulan_kode, cf, keterangan) VALUES
  ('R01', 'F01', 1.00, 'Mati total padahal sumber listrik normal berarti masalah ada di dalam unit'),
  ('R02', 'K01', 0.80, 'Tanpa lampu dan tanpa putaran kipas: tidak ada daya ke komponen utama'),
  ('R03', 'K01', 0.90, 'Bau gosong atau letupan adalah tanda khas PSU/adaptor rusak'),
  ('R04', 'K01', 0.60, 'Menyala sebentar lalu mati padahal listrik normal: daya tidak stabil'),
  ('R05', 'F06', 1.00, 'Layar kosong walau monitor dan kabel sudah dicek: masalah di unit komputer'),
  ('R06', 'K02', 0.85, 'Layar kosong dengan bunyi beep: pola khas RAM bermasalah'),
  ('R07', 'K03', 0.60, 'Layar kosong tanpa bunyi beep: curigai kartu grafis atau jalurnya'),
  ('R08', 'K02', 0.60, 'Mati sendiri disertai bunyi beep: curigai RAM'),
  ('R09', 'K04', 0.70, 'Pesan tidak ada perangkat boot: OS rusak atau disk tidak terdeteksi'),
  ('R10', 'K09', 0.85, 'Tidak bisa boot disertai bunyi klik harddisk: harddisk rusak'),
  ('R11', 'F03', 1.00, 'Disk 100% dan booting lama: penyimpanan menjadi bottleneck'),
  ('R12', 'K08', 0.80, 'Disk sibuk dan drive C: hampir penuh'),
  ('R13', 'K09', 0.85, 'Disk sibuk disertai bunyi klik: kerusakan fisik harddisk'),
  ('R14', 'K09', 0.70, 'Disk sibuk disertai file corrupt: bad sector'),
  ('R15', 'K08', 0.60, 'Lambat dan drive C: hampir penuh'),
  ('R16', 'K11', 0.80, 'Lambat disertai iklan atau program asing: malware/adware'),
  ('R17', 'K11', 0.70, 'Disk sibuk disertai iklan atau program asing: malware/adware'),
  ('R18', 'K10', 0.65, 'Lambat dan RAM selalu tinggi'),
  ('R19', 'K10', 0.75, 'RAM tinggi dan aplikasi sering hang'),
  ('R20', 'K12', 0.85, 'Layar biru muncul setelah instal driver atau update'),
  ('R21', 'K02', 0.85, 'Layar biru dengan pesan terkait memori'),
  ('R22', 'K04', 0.80, 'Layar biru dengan pesan terkait disk/boot'),
  ('R23', 'K12', 0.50, 'Layar biru acak saat beban berat: sering terkait driver GPU'),
  ('R24', 'K01', 0.55, 'Restart saat beban berat: PSU tidak sanggup memberi daya'),
  ('R25', 'F02', 1.00, 'Panas disertai penurunan performa/mati sendiri: overheating'),
  ('R26', 'K05', 0.85, 'Overheating, kipas kencang, dan ventilasi berdebu'),
  ('R27', 'K06', 0.85, 'Overheating dengan kipas lemah atau berhenti'),
  ('R28', 'K07', 0.75, 'Overheating pada komputer lama tanpa servis'),
  ('R29', 'K05', 0.60, 'Panas dengan ventilasi berdebu'),
  ('R30', 'K13', 0.75, 'Layar biru saat overheating'),
  ('R31', 'F04', 1.00, 'Semua perangkat offline dan lampu modem bermasalah: masalah di luar komputer'),
  ('R32', 'K14', 0.85, 'Masalah di luar komputer: modem/router/ISP'),
  ('R33', 'K14', 0.60, 'Semua perangkat offline dan "No Internet": curigai ISP/modem'),
  ('R34', 'F05', 1.00, 'Perangkat lain normal: masalah ada di komputer ini'),
  ('R35', 'K15', 0.85, 'Masalah di komputer dan Wi-Fi tidak terdeteksi'),
  ('R36', 'K16', 0.85, 'Masalah di komputer dan port LAN tidak menyala'),
  ('R37', 'K17', 0.75, 'Masalah di komputer dengan "No Internet"'),
  ('R38', 'K17', 0.80, 'Masalah di komputer dan hanya sebagian situs yang gagal dibuka (DNS)'),
  ('R39', 'K18', 0.85, 'Putus-putus dan komputer jauh dari router');

-- ------------------------------------------------------------ aturan_premis
INSERT INTO aturan_premis (aturan_kode, premis_kode) VALUES
  ('R01', 'G01'), ('R01', 'G09'),
  ('R02', 'F01'), ('R02', 'G02'), ('R02', 'G03'),
  ('R03', 'F01'), ('R03', 'G08'),
  ('R04', 'G04'), ('R04', 'G09'),
  ('R05', 'G06'), ('R05', 'G10'),
  ('R06', 'F06'), ('R06', 'G05'),
  ('R07', 'F06'),
  ('R08', 'G04'), ('R08', 'G05'),
  ('R09', 'G07'),
  ('R10', 'G07'), ('R10', 'G18'),
  ('R11', 'G12'), ('R11', 'G14'),
  ('R12', 'F03'), ('R12', 'G13'),
  ('R13', 'F03'), ('R13', 'G18'),
  ('R14', 'F03'), ('R14', 'G19'),
  ('R15', 'G11'), ('R15', 'G13'),
  ('R16', 'G11'), ('R16', 'G17'),
  ('R17', 'F03'), ('R17', 'G17'),
  ('R18', 'G11'), ('R18', 'G15'),
  ('R19', 'G15'), ('R19', 'G16'),
  ('R20', 'G20'), ('R20', 'G21'),
  ('R21', 'G20'), ('R21', 'G22'),
  ('R22', 'G20'), ('R22', 'G23'),
  ('R23', 'G20'), ('R23', 'G24'),
  ('R24', 'G24'), ('R24', 'G25'),
  ('R25', 'G26'), ('R25', 'G28'),
  ('R26', 'F02'), ('R26', 'G27'), ('R26', 'G29'),
  ('R27', 'F02'), ('R27', 'G30'),
  ('R28', 'F02'), ('R28', 'G31'),
  ('R29', 'G26'), ('R29', 'G29'),
  ('R30', 'F02'), ('R30', 'G20'),
  ('R31', 'G32'), ('R31', 'G33'),
  ('R32', 'F04'),
  ('R33', 'G32'), ('R33', 'G36'),
  ('R34', 'G34'),
  ('R35', 'F05'), ('R35', 'G35'),
  ('R36', 'F05'), ('R36', 'G37'),
  ('R37', 'F05'), ('R37', 'G36'),
  ('R38', 'F05'), ('R38', 'G39'),
  ('R39', 'G38'), ('R39', 'G40');

-- ------------------------------------------------------------------ solusi
INSERT INTO solusi (kerusakan_kode, urutan, langkah, kesulitan) VALUES
  -- K01 PSU / adaptor
  ('K01', 1, 'Cabut semua perangkat tambahan (USB, printer, flashdisk), lalu coba nyalakan lagi dengan komponen seminimal mungkin.', 'mudah'),
  ('K01', 2, 'Coba kabel power dan stopkontak lain. Pada laptop, coba charger lain dengan spesifikasi (voltase dan watt) yang sama.', 'mudah'),
  ('K01', 3, 'Pada PC, uji PSU dengan alat PSU tester atau ganti sementara dengan PSU yang diketahui normal.', 'sedang'),
  ('K01', 4, 'Jika tercium bau gosong atau terdengar letupan, hentikan penggunaan. Jangan membuka casing PSU sendiri karena ada kapasitor bertegangan tinggi. Bawa ke teknisi.', 'sulit'),
  ('K01', 5, 'Ganti PSU atau adaptor dengan yang berkapasitas (watt) sesuai kebutuhan komponen.', 'sedang'),

  -- K02 RAM
  ('K02', 1, 'Matikan komputer dan cabut kabel power. Sentuh logam casing untuk membuang listrik statis, lalu lepas dan pasang kembali modul RAM sampai terkunci.', 'mudah'),
  ('K02', 2, 'Bersihkan kontak emas RAM dengan penghapus karet (bukan pensil) dan tiup debu pada slot RAM.', 'mudah'),
  ('K02', 3, 'Jika ada lebih dari satu keping, coba satu per satu dan pindahkan slotnya untuk mengetahui keping atau slot yang rusak.', 'sedang'),
  ('K02', 4, 'Jika komputer bisa menyala, jalankan Windows Memory Diagnostic (ketik "mdsched" di menu Start) atau MemTest86.', 'sedang'),
  ('K02', 5, 'Ganti keping RAM yang terbukti rusak dengan tipe (DDR4/DDR5) dan kecepatan yang kompatibel.', 'sedang'),

  -- K03 GPU / jalur tampilan
  ('K03', 1, 'Pastikan kabel monitor (HDMI/DisplayPort) terpasang kuat. Pada PC dengan kartu grafis terpisah, colok ke port kartu grafis, bukan port motherboard.', 'mudah'),
  ('K03', 2, 'Lepas dan pasang ulang kartu grafis beserta kabel power tambahannya (PCIe).', 'sedang'),
  ('K03', 3, 'Jika prosesor punya grafis internal, lepas kartu grafis dan colok monitor ke port motherboard untuk menguji.', 'sedang'),
  ('K03', 4, 'Lakukan CMOS reset: cabut baterai CMOS selama 1 menit atau gunakan jumper CLR_CMOS.', 'sedang'),
  ('K03', 5, 'Jika layar tetap kosong, uji kartu grafis di komputer lain atau bawa ke teknisi.', 'sulit'),

  -- K04 OS korup / boot error
  ('K04', 1, 'Masuk BIOS/UEFI (tekan Del, F2, atau F10 saat komputer menyala), pastikan drive penyimpanan terdeteksi dan menjadi urutan boot pertama.', 'mudah'),
  ('K04', 2, 'Jalankan Startup Repair dari Windows Recovery Environment (boot dari flashdisk instalasi Windows, pilih Repair your computer).', 'sedang'),
  ('K04', 3, 'Dari Command Prompt di WinRE jalankan: chkdsk C: /f, lalu sfc /scannow /offbootdir=C:\ /offwindir=C:\Windows.', 'sedang'),
  ('K04', 4, 'Jika drive masih terbaca, cadangkan data penting lebih dulu ke media lain sebelum tindakan lanjutan.', 'sedang'),
  ('K04', 5, 'Jika perbaikan gagal, instal ulang Windows. Jika drive tidak terdeteksi sama sekali, periksa kabel atau ganti drive.', 'sedang'),

  -- K05 Debu
  ('K05', 1, 'Matikan komputer dan cabut kabel power (pada laptop, lepas juga charger).', 'mudah'),
  ('K05', 2, 'Bersihkan debu pada ventilasi, heatsink, dan kipas dengan air duster atau kompresor. Tahan bilah kipas agar tidak berputar terlalu kencang saat disemprot.', 'mudah'),
  ('K05', 3, 'Bersihkan filter debu casing dan pastikan lubang udara tidak tertutup. Jangan menaruh laptop di atas kasur atau bantal.', 'mudah'),
  ('K05', 4, 'Gunakan cooling pad untuk laptop dan atur posisi agar sirkulasi udara lancar.', 'mudah'),
  ('K05', 5, 'Pantau suhu dengan HWiNFO atau HWMonitor setelah pembersihan untuk memastikan suhunya turun.', 'mudah'),

  -- K06 Kipas rusak
  ('K06', 1, 'Pastikan kipas berputar saat komputer menyala dan konektornya terpasang di header kipas pada motherboard.', 'mudah'),
  ('K06', 2, 'Bersihkan bilah kipas dari debu dan pastikan tidak ada kabel yang menghalangi putarannya.', 'mudah'),
  ('K06', 3, 'Cek apakah putaran kipas (RPM) terbaca di BIOS atau HWiNFO.', 'sedang'),
  ('K06', 4, 'Ganti kipas dengan yang sesuai ukuran dan jenis konektor (3-pin/4-pin). Pada laptop, gunakan kipas sesuai tipe laptop.', 'sedang'),
  ('K06', 5, 'Pada laptop, jika ragu membongkar sendiri, serahkan ke teknisi agar tidak merusak komponen atau membatalkan garansi.', 'sulit'),

  -- K07 Thermal paste
  ('K07', 1, 'Bersihkan debu lebih dulu (lihat solusi untuk ventilasi tersumbat) karena sering menjadi penyebab utama.', 'mudah'),
  ('K07', 2, 'Lepas heatsink, lalu bersihkan pasta lama dengan isopropyl alcohol 90% ke atas dan kain bebas serat.', 'sedang'),
  ('K07', 3, 'Oleskan pasta termal baru sebesar sebutir kacang polong di tengah prosesor, lalu pasang heatsink dengan kencang dan merata.', 'sedang'),
  ('K07', 4, 'Uji suhu saat idle dan saat beban berat dengan HWiNFO untuk memastikan hasilnya.', 'sedang'),
  ('K07', 5, 'Jika perangkat masih bergaransi atau Anda tidak percaya diri membongkar, servis di teknisi resmi.', 'sulit'),

  -- K08 Storage penuh
  ('K08', 1, 'Buka Settings > System > Storage, lalu jalankan Storage Sense atau Disk Cleanup untuk menghapus file sementara.', 'mudah'),
  ('K08', 2, 'Uninstall aplikasi yang tidak lagi dipakai (Settings > Apps).', 'mudah'),
  ('K08', 3, 'Pindahkan foto, video, dan dokumen besar ke drive lain, flashdisk, atau penyimpanan cloud.', 'mudah'),
  ('K08', 4, 'Kosongkan Recycle Bin dan folder Downloads.', 'mudah'),
  ('K08', 5, 'Sisakan ruang kosong minimal 15-20%. Jika kapasitas memang kurang, pertimbangkan upgrade ke SSD berkapasitas lebih besar.', 'sedang'),

  -- K09 Harddisk / SSD rusak
  ('K09', 1, 'Segera cadangkan data penting ke media lain sebelum melakukan hal lain.', 'mudah'),
  ('K09', 2, 'Cek kesehatan drive dengan CrystalDiskInfo (status Good, Caution, atau Bad).', 'mudah'),
  ('K09', 3, 'Jalankan chkdsk C: /f /r (membutuhkan restart dan bisa memakan waktu lama).', 'sedang'),
  ('K09', 4, 'Kurangi pemakaian komputer, terutama jika terdengar bunyi klik, karena dapat memperparah kerusakan dan menghilangkan data.', 'mudah'),
  ('K09', 5, 'Ganti drive (disarankan SSD), lalu instal ulang atau kloning sistem.', 'sedang'),

  -- K10 RAM kurang
  ('K10', 1, 'Buka Task Manager > Processes, urutkan kolom Memory, lalu tutup aplikasi yang paling boros.', 'mudah'),
  ('K10', 2, 'Kurangi program startup: Task Manager > Startup apps > Disable untuk aplikasi yang tidak perlu.', 'mudah'),
  ('K10', 3, 'Kurangi jumlah tab browser terbuka atau aktifkan fitur Memory Saver di browser.', 'mudah'),
  ('K10', 4, 'Upgrade RAM (umumnya minimal 8 GB untuk penggunaan umum dan 16 GB untuk multitasking berat). Cek dulu tipe RAM dan slot yang tersedia.', 'sedang'),

  -- K11 Malware
  ('K11', 1, 'Putuskan koneksi internet sementara jika terlihat aktivitas yang mencurigakan.', 'mudah'),
  ('K11', 2, 'Jalankan pemindaian penuh dengan Microsoft Defender (Windows Security > Virus & threat protection > Scan options > Full scan).', 'mudah'),
  ('K11', 3, 'Uninstall program yang tidak dikenal (Settings > Apps) dan hapus ekstensi browser yang mencurigakan.', 'mudah'),
  ('K11', 4, 'Lakukan pemindaian tambahan dengan Malwarebytes untuk adware dan program tidak diinginkan.', 'sedang'),
  ('K11', 5, 'Ganti password akun penting dari perangkat yang bersih. Jika masalah berlanjut, cadangkan data lalu reset atau instal ulang Windows.', 'sedang'),

  -- K12 Driver / update
  ('K12', 1, 'Masuk Safe Mode: tahan Shift sambil klik Restart, lalu Troubleshoot > Advanced options > Startup Settings > Safe Mode.', 'sedang'),
  ('K12', 2, 'Uninstall update terbaru: Settings > Windows Update > Update history > Uninstall updates.', 'sedang'),
  ('K12', 3, 'Kembalikan driver lama: Device Manager > klik kanan perangkat > Properties > Driver > Roll Back Driver.', 'sedang'),
  ('K12', 4, 'Instal driver yang stabil dari situs resmi pabrikan perangkat, bukan dari situs pihak ketiga.', 'sedang'),
  ('K12', 5, 'Gunakan System Restore untuk kembali ke titik sebelum masalah muncul.', 'sedang'),

  -- K13 Overheat -> BSOD
  ('K13', 1, 'Pantau suhu dengan HWiNFO. Suhu CPU yang terus berada di sekitar 90 derajat Celsius saat beban menandakan masalah pendinginan.', 'mudah'),
  ('K13', 2, 'Bersihkan debu dan pastikan semua kipas berputar normal.', 'mudah'),
  ('K13', 3, 'Ganti thermal paste jika perangkat sudah lama dipakai.', 'sedang'),
  ('K13', 4, 'Sementara itu kurangi beban: tutup aplikasi berat, gunakan power plan Balanced, dan hindari game berat sampai pendinginan diperbaiki.', 'mudah'),
  ('K13', 5, 'Jika layar biru masih muncul setelah suhu normal, periksa RAM dan driver.', 'sedang'),

  -- K14 ISP / modem
  ('K14', 1, 'Periksa lampu internet/LOS pada modem. Lampu merah biasanya berarti sinyal dari penyedia layanan (kabel fiber/jaringan) bermasalah.', 'mudah'),
  ('K14', 2, 'Restart modem/router: cabut daya selama 30 detik, colok kembali, lalu tunggu 2-3 menit.', 'mudah'),
  ('K14', 3, 'Periksa kabel fiber dan kabel LAN dari modem: pastikan tidak tertekuk tajam atau terlepas.', 'mudah'),
  ('K14', 4, 'Cek info gangguan dari ISP, lalu hubungi layanan pelanggan dan sebutkan kondisi lampu modem jika lampu tetap merah.', 'mudah'),

  -- K15 Adapter Wi-Fi / driver
  ('K15', 1, 'Pastikan mode pesawat (Airplane mode) mati dan Wi-Fi aktif. Pada laptop, cek tombol Fn khusus Wi-Fi.', 'mudah'),
  ('K15', 2, 'Jalankan Network Troubleshooter: Settings > System > Troubleshoot > Other troubleshooters > Network and Internet.', 'mudah'),
  ('K15', 3, 'Buka Device Manager > Network adapters, klik kanan adapter Wi-Fi, lalu pilih Enable device atau Update driver.', 'sedang'),
  ('K15', 4, 'Lakukan Network reset: Settings > Network & internet > Advanced network settings > Network reset.', 'sedang'),
  ('K15', 5, 'Jika adapter tidak muncul sama sekali di Device Manager, kemungkinan perangkat kerasnya rusak. Gunakan adapter Wi-Fi USB atau ganti kartu Wi-Fi.', 'sedang'),

  -- K16 LAN
  ('K16', 1, 'Cabut dan colok ulang kedua ujung kabel LAN sampai terdengar bunyi klik.', 'mudah'),
  ('K16', 2, 'Coba kabel LAN lain dan port lain pada router atau switch.', 'mudah'),
  ('K16', 3, 'Perhatikan lampu pada port LAN: lampu menyala atau berkedip menandakan ada koneksi fisik.', 'mudah'),
  ('K16', 4, 'Di Device Manager > Network adapters, pastikan adapter Ethernet aktif, lalu update atau instal ulang drivernya.', 'sedang'),
  ('K16', 5, 'Coba adapter USB-to-LAN. Jika berhasil, port LAN bawaan kemungkinan rusak.', 'sedang'),

  -- K17 IP / DNS
  ('K17', 1, 'Buka Command Prompt sebagai administrator, lalu jalankan: ipconfig /release dan ipconfig /renew.', 'sedang'),
  ('K17', 2, 'Bersihkan cache DNS dengan perintah: ipconfig /flushdns.', 'sedang'),
  ('K17', 3, 'Ganti DNS ke 1.1.1.1 dan 8.8.8.8 (properti adapter jaringan > Internet Protocol Version 4 > Use the following DNS server addresses).', 'sedang'),
  ('K17', 4, 'Reset Winsock dengan perintah: netsh winsock reset, lalu restart komputer.', 'sedang'),
  ('K17', 5, 'Pastikan tidak ada proxy atau VPN aktif yang mengganggu (Settings > Network & internet > Proxy).', 'mudah'),

  -- K18 Sinyal lemah
  ('K18', 1, 'Dekatkan komputer ke router, atau pindahkan router ke posisi yang lebih tinggi dan terbuka.', 'mudah'),
  ('K18', 2, 'Jauhkan dari penghalang (dinding beton, lemari logam) dan sumber interferensi seperti microwave.', 'mudah'),
  ('K18', 3, 'Gunakan pita 5 GHz untuk jarak dekat (lebih cepat) atau 2.4 GHz untuk jarak jauh, dan coba ganti kanal Wi-Fi di pengaturan router.', 'sedang'),
  ('K18', 4, 'Pasang Wi-Fi extender atau sistem mesh, atau gunakan kabel LAN untuk komputer yang jarang dipindah.', 'sedang');

COMMIT;
