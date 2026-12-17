'use strict';
// Antarmuka Pakar Komputer. JavaScript biasa tanpa framework.
// Semua teks dari server disisipkan lewat textContent / node DOM, tidak pernah lewat innerHTML.

const CONTOH = [
  { nama: 'Laptop mati total', gejala: ['G01', 'G09', 'G02', 'G03'] },
  { nama: 'Layar kosong dan bunyi beep', gejala: ['G06', 'G10', 'G05'] },
  { nama: 'Lambat dan disk 100%', gejala: ['G11', 'G12', 'G13', 'G14', 'G18'] },
  { nama: 'Blue screen setelah update', gejala: ['G20', 'G21'] },
  { nama: 'Panas, bising, dan berdebu', gejala: ['G26', 'G27', 'G28', 'G29'] },
  { nama: 'Internet mati di semua perangkat', gejala: ['G32', 'G33'] },
  { nama: 'Wi-Fi tidak terdeteksi', gejala: ['G34', 'G35'] },
];
const LABEL_URGENSI = { tinggi: 'Urgensi tinggi', sedang: 'Urgensi sedang', rendah: 'Urgensi rendah' };
const LABEL_TINGKAT = { mudah: 'Mudah', sedang: 'Sedang', sulit: 'Perlu teknisi' };
const SARAN_TANYA = [
  'Mulai dari langkah mana?',
  'Apakah aman saya perbaiki sendiri?',
  'Kapan saya harus ke teknisi?',
];

const state = {
  kategori: [],
  dipilih: new Set(),
  hasil: null,
  chat: [],
  status: { ok: false, mesin: 'Forward Chaining', database: 'SQLite' },
  token: 0,
  sedangMenjawab: false,
  kb: null,
};

// ------------------------------------------------------------------ util
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const PROP_LANGSUNG = new Set(['id', 'type', 'value', 'checked', 'disabled', 'hidden', 'placeholder', 'name', 'tabIndex']);
/** Pembuat elemen DOM: h('div', {class:'x', on:{click}}, anak...) */
function h(tag, props = {}, ...anak) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (PROP_LANGSUNG.has(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  const tambah = (a) => {
    if (a == null || a === false) return;
    if (Array.isArray(a)) a.forEach(tambah);
    else el.append(a instanceof Node ? a : document.createTextNode(String(a)));
  };
  anak.forEach(tambah);
  return el;
}

async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Tidak dapat terhubung ke server. Pastikan server masih berjalan.');
  }
  if (res.status === 204) return null;
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* balasan bukan JSON */
  }
  if (!res.ok) throw new Error(data?.galat || `Permintaan gagal (HTTP ${res.status}).`);
  return data;
}

function tampilPesan(teks) {
  const el = $('#pesan');
  el.textContent = teks;
  el.hidden = false;
}
const hapusPesan = () => {
  $('#pesan').hidden = true;
};

function setStatus(tingkat, teks) {
  const el = $('#status');
  el.textContent = teks;
  if (tingkat) el.dataset.tingkat = tingkat;
  else delete el.dataset.tingkat;
}

const formatWaktu = (iso) =>
  new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

// ------------------------------------------------- teks kaya (aman) untuk jawaban AI
function inlineNodes(teks) {
  const hasil = [];
  const re = /\*\*(.+?)\*\*/g;
  let akhir = 0;
  let m;
  while ((m = re.exec(teks))) {
    if (m.index > akhir) hasil.push(teks.slice(akhir, m.index));
    hasil.push(h('strong', { text: m[1] }));
    akhir = re.lastIndex;
  }
  if (akhir < teks.length) hasil.push(teks.slice(akhir));
  return hasil;
}

/** Mengubah teks sederhana (paragraf, daftar bernomor/bullet, **tebal**) menjadi elemen DOM. */
function renderRich(teks) {
  const root = h('div', { class: 'rich' });
  let daftar = null;
  let jenis = null;
  let paragraf = [];
  const tutupParagraf = () => {
    if (paragraf.length) root.append(h('p', {}, inlineNodes(paragraf.join(' '))));
    paragraf = [];
  };
  for (const mentah of String(teks).split(/\r?\n/)) {
    const baris = mentah.trim();
    if (!baris) {
      tutupParagraf();
      daftar = jenis = null;
      continue;
    }
    const heading = /^#{1,6}\s+(.*)$/.exec(baris);
    const bernomor = /^\d+[.)]\s+(.*)$/.exec(baris);
    const bullet = /^[-*•]\s+(.*)$/.exec(baris);
    if (heading) {
      tutupParagraf();
      daftar = jenis = null;
      root.append(h('p', {}, h('strong', { text: heading[1].replace(/\*\*/g, '') })));
    } else if (bernomor || bullet) {
      tutupParagraf();
      const mau = bernomor ? 'ol' : 'ul';
      if (jenis !== mau) {
        daftar = h(mau);
        root.append(daftar);
        jenis = mau;
      }
      daftar.append(h('li', {}, inlineNodes((bernomor || bullet)[1])));
    } else {
      daftar = jenis = null;
      paragraf.push(baris);
    }
  }
  tutupParagraf();
  return root;
}

// ------------------------------------------------------------------ navigasi
function pindahView(nama) {
  for (const v of $$('.view')) v.hidden = v.id !== `view-${nama}`;
  for (const b of $$('.tab button')) {
    if (b.dataset.view === nama) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  hapusPesan();
  if (nama === 'riwayat') muatRiwayat();
  if (nama === 'kb') muatKb();
  window.scrollTo({ top: 0 });
}

// ------------------------------------------------------------------ pilih gejala
function renderDaftarGejala() {
  const wadah = $('#daftar-gejala');
  wadah.replaceChildren(
    ...state.kategori.map((k) =>
      h(
        'section',
        { class: 'kelompok', 'data-kategori': k.kode },
        h('div', { class: 'kelompok-judul' }, h('h2', { text: k.nama }), h('span', { class: 'hitung', text: `${k.gejala.length} gejala` })),
        h(
          'ul',
          { class: 'gejala-daftar' },
          ...k.gejala.map((g) =>
            h(
              'li',
              { 'data-cari': `${g.nama} ${g.kode}`.toLowerCase() },
              h(
                'label',
                { class: 'gejala-baris' },
                h('input', { type: 'checkbox', name: 'gejala', value: g.kode }),
                h('span', { class: 'teks', text: g.nama }),
                h('span', { class: 'kode', text: g.kode })
              )
            )
          )
        )
      )
    )
  );
}

function sinkronCheckbox() {
  for (const cb of $$('input[name="gejala"]')) cb.checked = state.dipilih.has(cb.value);
}

function namaGejala(kode) {
  for (const k of state.kategori) {
    const g = k.gejala.find((x) => x.kode === kode);
    if (g) return g.nama;
  }
  return kode;
}

function perbaruiRingkasan() {
  const n = state.dipilih.size;
  $('#jumlah-dipilih').textContent = n === 0 ? 'Belum ada' : `${n} gejala`;
  $('#petunjuk-kosong').hidden = n > 0;
  $('#btn-diagnosa').disabled = n === 0;
  $('#btn-reset').disabled = n === 0;
  $('#chip-dipilih').replaceChildren(
    ...[...state.dipilih].sort().map((kode) =>
      h(
        'li',
        { class: 'chip' },
        h('span', { class: 'kode', text: kode }),
        namaGejala(kode),
        h('button', {
          type: 'button',
          text: '×',
          'aria-label': `Hapus gejala ${namaGejala(kode)}`,
          on: {
            click: () => {
              state.dipilih.delete(kode);
              sinkronCheckbox();
              perbaruiRingkasan();
            },
          },
        })
      )
    )
  );
  for (const k of state.kategori) {
    const ada = k.gejala.filter((g) => state.dipilih.has(g.kode)).length;
    const el = $(`.kelompok[data-kategori="${k.kode}"] .hitung`);
    if (!el) continue;
    el.textContent = ada > 0 ? `${ada} dipilih` : `${k.gejala.length} gejala`;
    el.classList.toggle('ada', ada > 0);
  }
}

function saringGejala() {
  const kunci = $('#cari').value.trim().toLowerCase();
  let terlihat = 0;
  for (const li of $$('.gejala-daftar li')) {
    const cocok = !kunci || li.dataset.cari.includes(kunci);
    li.hidden = !cocok;
    if (cocok) terlihat += 1;
  }
  for (const sec of $$('.kelompok')) sec.hidden = !$$('li:not([hidden])', sec).length;
  $('#tak-ada-gejala').hidden = terlihat > 0;
}

function isiContoh() {
  const sel = $('#contoh');
  CONTOH.forEach((c, i) => sel.append(h('option', { value: String(i), text: c.nama })));
  sel.addEventListener('change', () => {
    const c = CONTOH[Number(sel.value)];
    sel.value = '';
    if (!c) return;
    state.dipilih = new Set(c.gejala);
    sinkronCheckbox();
    perbaruiRingkasan();
  });
}

// ------------------------------------------------------------------ hasil
const chipRef = (r) =>
  h(
    'span',
    { class: `chip ${r.tipe === 'fakta' ? 'f' : r.tipe === 'kerusakan' ? 'k' : 'g'}` },
    h('span', { class: 'kode', text: r.kode }),
    r.nama
  );

const badgeUrgensi = (u) => h('span', { class: `urgensi ${u}`, text: LABEL_URGENSI[u] ?? u });

function meterLed(persen) {
  const nyala = Math.max(1, Math.round(persen / 10));
  return h(
    'div',
    { class: 'meter' },
    h(
      'div',
      { class: 'led', role: 'img', 'aria-label': `Tingkat keyakinan ${persen} persen` },
      Array.from({ length: 10 }, (_, i) => h('span', { class: `seg${i < nyala ? ' on' : ''}`, style: `--i:${i}` }))
    ),
    h('span', { class: 'persen', text: `${persen}%` }),
    h('span', { class: 'label', text: 'keyakinan' })
  );
}

const daftarLangkah = (solusi) =>
  h(
    'ol',
    { class: 'langkah' },
    ...solusi.map((s) =>
      h(
        'li',
        {},
        h('div', { class: 'isi' }, s.langkah, h('span', { class: `tingkat ${s.kesulitan}`, text: LABEL_TINGKAT[s.kesulitan] ?? s.kesulitan }))
      )
    )
  );

const aturanRef = (d) =>
  h('p', { class: 'aturan-ref' }, 'Aturan yang terpicu: ', h('span', { class: 'kode-mono', text: d.aturan.join(', ') }));

function kartuUtama(d) {
  return h(
    'article',
    { class: 'utama-diag' },
    h('div', { class: 'diag-kepala' }, h('h2', { text: d.nama }), badgeUrgensi(d.urgensi)),
    h('p', { class: 'diag-kategori', text: `Dugaan utama, kelompok ${d.kategori}` }),
    meterLed(d.persen),
    h('p', { class: 'deskripsi', text: d.deskripsi }),
    h('h3', { class: 'langkah-judul', text: 'Yang bisa Anda coba, dari yang paling mudah' }),
    daftarLangkah(d.solusi),
    aturanRef(d)
  );
}

function barisLain(d) {
  return h(
    'details',
    { class: 'lain' },
    h('summary', {}, h('h3', { text: d.nama }), badgeUrgensi(d.urgensi), meterLed(d.persen)),
    h('div', { class: 'lain-isi' }, h('p', { class: 'deskripsi', text: d.deskripsi }), h('h3', { class: 'langkah-judul', text: 'Langkah yang bisa dicoba' }), daftarLangkah(d.solusi), aturanRef(d))
  );
}

function bagianKandidat(hsl) {
  return h(
    'section',
    {},
    h('h2', { text: 'Perlu dicek lebih lanjut' }),
    h(
      'p',
      { class: 'kandidat-catatan' },
      'Dugaan di bawah belum cukup kuat karena sebagian syaratnya belum Anda pilih. Jika gejala yang disebut juga terjadi, tambahkan lalu diagnosa lagi.'
    ),
    h(
      'ul',
      { class: 'kandidat-daftar' },
      ...hsl.kandidat.map((c) =>
        h(
          'li',
          {},
          h('strong', { text: c.nama }),
          h('p', { class: 'sub', text: `${c.cocok} dari ${c.total} syarat sudah terpenuhi` }),
          h('div', { class: 'cek chip-daftar' }, ...c.kurang.map((k) => h('span', { class: `chip ${k.tipe === 'fakta' ? 'f' : ''}` }, h('span', { class: 'kode', text: k.kode }), k.nama)))
        )
      )
    )
  );
}

function renderJejak(hsl) {
  const grup = {};
  for (const j of hsl.jejak) (grup[j.iterasi] ||= []).push(j);
  const putaran = Object.keys(grup)
    .map(Number)
    .sort((a, b) => a - b)
    .map((n) =>
      h(
        'div',
        { class: 'putaran' },
        h('h3', { text: `Putaran ${n}` }),
        h(
          'ul',
          {},
          ...grup[n].map((j) => {
            const rantai = [];
            j.jika.forEach((p, i) => {
              if (i > 0) rantai.push(h('span', { class: 'sambung', text: 'dan' }));
              rantai.push(chipRef(p));
            });
            rantai.push(h('span', { class: 'sambung', text: 'maka' }), chipRef(j.maka));
            const catatan = [j.keterangan, `Keyakinan ${Math.round(j.cf_efektif * 100)}%`].filter(Boolean).join('. ');
            return h('li', { class: 'aturan-baris' }, h('span', { class: 'kode-mono', text: j.aturan }), h('div', { class: 'rantai' }, rantai), h('p', { class: 'catatan', text: catatan }));
          })
        )
      )
    );

  return h(
    'details',
    { class: 'jejak' },
    h('summary', { text: 'Lihat cara sistem menyimpulkan' }),
    h(
      'div',
      { class: 'jejak-isi' },
      h(
        'p',
        { class: 'jejak-intro' },
        'Sistem memulai dari gejala yang Anda pilih, lalu menerapkan aturan jika-maka berulang kali (forward chaining). Kesimpulan sementara dipakai lagi pada putaran berikutnya sampai tidak ada aturan baru yang cocok.'
      ),
      putaran.length ? putaran : h('p', { class: 'kosong', text: 'Belum ada aturan yang terpenuhi, jadi tidak ada jejak penalaran.' })
    )
  );
}

function skeleton() {
  return h(
    'div',
    {},
    h('div', { class: 'skel', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')),
    h('p', { class: 'skel-catatan', text: 'AI sedang menyusun penjelasan dalam bahasa yang mudah dipahami.' })
  );
}

function renderPenjelasan() {
  const el = $('#kartu-penjelasan');
  if (!el || !state.hasil) return;
  const hsl = state.hasil;
  const lencana = hsl.menunggu
    ? h('span', { class: 'sumber', text: 'Menyusun' })
    : h('span', { class: `sumber ${hsl.sumber_penjelasan}`, text: hsl.sumber_penjelasan === 'llm' ? 'Disusun oleh AI' : 'Penjelasan otomatis' });
  el.replaceChildren(
    h('div', { class: 'panel-kepala' }, h('h2', { text: 'Penjelasan' }), lencana),
    h('div', { class: 'panel-isi' }, hsl.menunggu ? skeleton() : renderRich(hsl.penjelasan), hsl.peringatan ? h('p', { class: 'peringatan', text: hsl.peringatan }) : null)
  );
}

function tambahChat(pesan) {
  const log = $('#chat-log');
  if (!log) return;
  const gelembung = h('div', { class: `pesan-chat ${pesan.role}` }, renderRich(pesan.content));
  if (pesan.role === 'assistant') {
    gelembung.append(h('span', { class: `sumber ${pesan.sumber === 'llm' ? 'llm' : ''}`, text: pesan.sumber === 'llm' ? 'Disusun oleh AI' : 'Jawaban otomatis' }));
    if (pesan.peringatan) gelembung.append(h('p', { class: 'peringatan', text: pesan.peringatan }));
  }
  log.append(gelembung);
  log.scrollTop = log.scrollHeight;
  return gelembung;
}

async function kirimPertanyaan(teks) {
  if (state.sedangMenjawab || !state.hasil) return;
  state.sedangMenjawab = true;
  const tombol = $('#chat-kirim');
  if (tombol) tombol.disabled = true;
  const sebelumnya = state.chat.map(({ role, content }) => ({ role, content })).slice(-6);
  state.chat.push({ role: 'user', content: teks });
  tambahChat({ role: 'user', content: teks });
  const tunggu = h('div', { class: 'pesan-chat assistant', text: 'Sedang menulis jawaban...' });
  $('#chat-log').append(tunggu);
  try {
    const res = await api('/api/tanya', {
      method: 'POST',
      body: { gejala: state.hasil.gejala.map((g) => g.kode), pertanyaan: teks, riwayat_chat: sebelumnya },
    });
    tunggu.remove();
    state.chat.push({ role: 'assistant', content: res.jawaban });
    tambahChat({ role: 'assistant', content: res.jawaban, sumber: res.sumber, peringatan: res.peringatan });
  } catch (err) {
    tunggu.remove();
    state.chat.pop();
    tambahChat({ role: 'assistant', content: `Pertanyaan belum terkirim: ${err.message}`, sumber: 'template' });
  } finally {
    state.sedangMenjawab = false;
    if (tombol) tombol.disabled = false;
  }
}

function buatPanelChat() {
  const input = h('input', { type: 'text', id: 'chat-input', maxlength: '500', placeholder: 'Tulis pertanyaan Anda', 'aria-label': 'Pertanyaan lanjutan', autocomplete: 'off' });
  return h(
    'section',
    { class: 'panel', id: 'kartu-chat' },
    h('div', { class: 'panel-kepala' }, h('h2', { text: 'Tanya lebih lanjut' })),
    h('div', { class: 'chat-log', id: 'chat-log', role: 'log', 'aria-live': 'polite' }),
    h('div', { class: 'saran' }, ...SARAN_TANYA.map((t) => h('button', { type: 'button', text: t, on: { click: () => kirimPertanyaan(t) } }))),
    h(
      'form',
      {
        class: 'form-chat',
        on: {
          submit: (e) => {
            e.preventDefault();
            const t = input.value.trim();
            if (!t) return;
            input.value = '';
            kirimPertanyaan(t);
          },
        },
      },
      input,
      h('button', { class: 'btn utama', type: 'submit', id: 'chat-kirim', text: 'Kirim' })
    )
  );
}

function renderHasil() {
  const hsl = state.hasil;
  const n = hsl.gejala.length;
  const meta =
    hsl.jumlah_iterasi === 0
      ? `${n} gejala dianalisis. Belum ada aturan yang terpenuhi.`
      : `${n} gejala dianalisis dalam ${hsl.jumlah_iterasi} putaran penalaran.`;
  const [utama, ...lain] = hsl.diagnosis;

  const kolomUtama = h('div', { class: 'kolom-utama' });
  if (utama) {
    kolomUtama.append(kartuUtama(utama));
    if (lain.length) {
      kolomUtama.append(h('section', {}, h('h2', { class: 'lain-judul', text: 'Kemungkinan lain' }), ...lain.map(barisLain)));
    }
  } else {
    kolomUtama.append(
      h(
        'section',
        {},
        h('h2', { text: 'Belum ada kesimpulan' }),
        h('p', { class: 'kosong', text: 'Gejala yang dipilih belum memenuhi satu pun aturan di basis pengetahuan. Tambahkan gejala lain yang Anda alami, lalu diagnosa lagi.' }),
        h('button', { type: 'button', class: 'btn utama', text: 'Tambah gejala', on: { click: kembaliKePicker } })
      )
    );
  }
  if (hsl.kandidat.length) kolomUtama.append(bagianKandidat(hsl));

  $('#hasil').replaceChildren(
    h(
      'div',
      { class: 'hasil-kepala' },
      h('div', {}, h('h1', { id: 'judul-hasil', tabIndex: -1, text: 'Hasil diagnosa' }), h('p', { class: 'meta', text: hsl.waktu ? `${meta} Disimpan ${formatWaktu(hsl.waktu)}.` : meta })),
      h(
        'div',
        { class: 'hasil-aksi' },
        h('button', { type: 'button', class: 'btn garis', text: 'Ubah gejala', on: { click: kembaliKePicker } }),
        h('button', { type: 'button', class: 'btn teks', text: 'Diagnosa baru', on: { click: diagnosaBaru } })
      )
    ),
    h('ul', { class: 'chip-daftar gejala-ringkas', 'aria-label': 'Gejala yang dianalisis' }, ...hsl.gejala.map((g) => h('li', { class: 'chip' }, h('span', { class: 'kode', text: g.kode }), g.nama))),
    h('div', { class: 'tata-hasil' }, kolomUtama, h('div', { class: 'kolom-samping' }, h('section', { class: 'panel', id: 'kartu-penjelasan' }), buatPanelChat())),
    renderJejak(hsl)
  );
  renderPenjelasan();
}

function tampilkanHasil() {
  $('#picker').hidden = true;
  $('#hasil').hidden = false;
  renderHasil();
  window.scrollTo({ top: 0 });
  $('#judul-hasil')?.focus({ preventScroll: true });
}

function kembaliKePicker() {
  $('#hasil').hidden = true;
  $('#picker').hidden = false;
  window.scrollTo({ top: 0 });
}

function diagnosaBaru() {
  state.dipilih.clear();
  sinkronCheckbox();
  perbaruiRingkasan();
  kembaliKePicker();
}

async function jalankanDiagnosa() {
  if (state.dipilih.size === 0) return;
  hapusPesan();
  const gejala = [...state.dipilih];
  const token = ++state.token;
  const tombol = $('#btn-diagnosa');
  tombol.disabled = true;
  tombol.textContent = 'Memproses...';
  try {
    // Satu permintaan menjalankan Forward Chaining, membuat penjelasan, dan menyimpan riwayat.
    const penuh = await api('/api/diagnosa', { method: 'POST', body: { gejala } });
    if (token !== state.token) return;
    state.hasil = {
      ...penuh,
      menunggu: false,
    };
    state.chat = [];
    tampilkanHasil();

  } catch (err) {
    tampilPesan(err.message);
  } finally {
    tombol.textContent = 'Diagnosa sekarang';
    tombol.disabled = state.dipilih.size === 0;
  }
}

// ------------------------------------------------------------------ riwayat
async function muatRiwayat() {
  const wadah = $('#isi-riwayat');
  try {
    const daftar = await api('/api/riwayat');
    if (daftar.length === 0) {
      wadah.replaceChildren(
        h('p', { class: 'kosong' }, h('strong', { text: 'Belum ada riwayat. ' }), 'Hasil diagnosa akan tersimpan di sini setelah Anda menjalankannya.'),
        h('button', { type: 'button', class: 'btn utama', text: 'Mulai diagnosa', on: { click: () => pindahView('diagnosa') } })
      );
      return;
    }
    wadah.replaceChildren(
      h(
        'div',
        { class: 'tabel-bungkus' },
        h(
          'table',
          {},
          h('thead', {}, h('tr', {}, h('th', { text: 'Waktu' }), h('th', { text: 'Dugaan utama' }), h('th', { class: 'angka', text: 'Keyakinan' }), h('th', { class: 'angka', text: 'Gejala' }), h('th', { text: 'Penjelasan' }))),
          h(
            'tbody',
            {},
            ...daftar.map((r) =>
              h(
                'tr',
                { class: 'baris-klik', on: { click: () => bukaRiwayat(r.id) } },
                h('td', {}, h('button', { type: 'button', text: formatWaktu(r.waktu), on: { click: (e) => { e.stopPropagation(); bukaRiwayat(r.id); } } })),
                h('td', { text: r.diagnosis_utama ?? 'Belum ada kesimpulan' }),
                h('td', { class: 'angka', text: r.cf_utama == null ? '-' : `${Math.round(r.cf_utama * 100)}%` }),
                h('td', { class: 'angka', text: String(r.jumlah_gejala) }),
                h('td', { text: r.sumber_penjelasan === 'llm' ? 'AI' : 'Otomatis' })
              )
            )
          )
        )
      ),
      h('div', { class: 'riwayat-aksi' }, h('button', { type: 'button', class: 'btn teks', text: 'Hapus semua riwayat', on: { click: hapusRiwayat } }))
    );
  } catch (err) {
    tampilPesan(err.message);
  }
}

async function bukaRiwayat(id) {
  try {
    const data = await api(`/api/riwayat/${id}`);
    state.token += 1;
    state.dipilih = new Set(data.gejala.map((g) => g.kode));
    sinkronCheckbox();
    perbaruiRingkasan();
    state.hasil = { ...data, menunggu: false };
    state.chat = [];
    pindahView('diagnosa');
    tampilkanHasil();
  } catch (err) {
    tampilPesan(err.message);
  }
}

async function hapusRiwayat() {
  if (!window.confirm('Hapus semua riwayat diagnosa? Tindakan ini tidak bisa dibatalkan.')) return;
  try {
    await api('/api/riwayat', { method: 'DELETE' });
    muatRiwayat();
  } catch (err) {
    tampilPesan(err.message);
  }
}

// ------------------------------------------------------------------ basis pengetahuan
async function muatKb() {
  const wadah = $('#isi-kb');
  try {
    state.kb ??= await api('/api/kb');
  } catch (err) {
    tampilPesan(err.message);
    return;
  }
  const { ringkasan, aturan } = state.kb;
  const cari = h('input', { type: 'search', class: 'kb-cari', placeholder: 'Cari aturan, gejala, atau diagnosis', 'aria-label': 'Cari aturan' });
  const daftar = h(
    'ul',
    { class: 'kb-aturan' },
    ...aturan.map((r) => {
      const rantai = [];
      r.jika.forEach((p, i) => {
        if (i > 0) rantai.push(h('span', { class: 'sambung', text: 'dan' }));
        rantai.push(chipRef({ ...p, tipe: { G: 'gejala', F: 'fakta', K: 'kerusakan' }[p.kode[0]] }));
      });
      rantai.push(h('span', { class: 'sambung', text: 'maka' }), chipRef({ ...r.maka, tipe: { F: 'fakta', K: 'kerusakan' }[r.maka.kode[0]] }));
      const teks = [r.kode, ...r.jika.map((p) => `${p.kode} ${p.nama}`), `${r.maka.kode} ${r.maka.nama}`, r.keterangan].join(' ').toLowerCase();
      return h(
        'li',
        { 'data-cari': teks },
        h('span', { class: 'kode-mono', text: r.kode }),
        h('div', { class: 'rantai' }, rantai),
        h('span', { class: 'cf', text: `keyakinan ${Math.round(r.cf * 100)}%` }),
        h('p', { class: 'catatan', text: r.keterangan })
      );
    })
  );
  cari.addEventListener('input', () => {
    const kunci = cari.value.trim().toLowerCase();
    for (const li of $$('li', daftar)) li.hidden = Boolean(kunci) && !li.dataset.cari.includes(kunci);
  });
  wadah.replaceChildren(
    h(
      'ul',
      { class: 'ringkas-kb' },
      h('li', {}, h('strong', { text: ringkasan.gejala }), 'gejala'),
      h('li', {}, h('strong', { text: ringkasan.fakta }), 'fakta antara'),
      h('li', {}, h('strong', { text: ringkasan.kerusakan }), 'diagnosis'),
      h('li', {}, h('strong', { text: ringkasan.aturan }), 'aturan')
    ),
    cari,
    daftar
  );
}

// ------------------------------------------------------------------ mulai
async function mulai() {
  isiContoh();
  for (const b of $$('.tab button')) b.addEventListener('click', () => pindahView(b.dataset.view));
  $('#form-gejala').addEventListener('change', (e) => {
    if (e.target.name !== 'gejala') return;
    if (e.target.checked) state.dipilih.add(e.target.value);
    else state.dipilih.delete(e.target.value);
    perbaruiRingkasan();
  });
  $('#form-gejala').addEventListener('submit', (e) => e.preventDefault());
  $('#cari').addEventListener('input', saringGejala);
  $('#btn-diagnosa').addEventListener('click', jalankanDiagnosa);
  $('#btn-reset').addEventListener('click', () => {
    state.dipilih.clear();
    sinkronCheckbox();
    perbaruiRingkasan();
  });

  try {
    const [kesehatan, kategori] = await Promise.all([api('/api/health'), api('/api/gejala')]);
    state.status = kesehatan;
    state.kategori = kategori;
    setStatus('ok', 'Forward Chaining aktif · SQLite terhubung');
    renderDaftarGejala();
    perbaruiRingkasan();
  } catch (err) {
    setStatus('gagal', 'Server tidak terjangkau');
    tampilPesan(err.message);
  }
}

mulai();
