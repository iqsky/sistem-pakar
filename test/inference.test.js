import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, loadKnowledge } from '../src/db.js';
import { diagnose, forwardChaining, gabungCF } from '../src/inference.js';

const db = openDatabase(':memory:');
const kb = loadKnowledge(db);
const top = (hasil) => hasil.diagnosis.map((d) => `${d.kode}:${d.persen}`);

// ------------------------------------------------------- integritas data
test('basis pengetahuan: semua premis dan kesimpulan merujuk ke kode yang ada', () => {
  const fakta = new Set(kb.fakta.map((f) => f.kode));
  const kerusakan = new Set(kb.kerusakan.map((k) => k.kode));
  for (const r of kb.aturan) {
    assert.ok(r.premis.length > 0, `${r.kode} tidak punya premis`);
    for (const p of r.premis) {
      assert.ok(kb.gejalaSet.has(p) || fakta.has(p), `${r.kode}: premis ${p} tidak ada di gejala/fakta`);
    }
    assert.ok(fakta.has(r.kesimpulan) || kerusakan.has(r.kesimpulan), `${r.kode}: kesimpulan ${r.kesimpulan} tidak ada`);
  }
});

test('basis pengetahuan: setiap fakta antara dan kerusakan punya aturan penyimpul', () => {
  const disimpulkan = new Set(kb.aturan.map((r) => r.kesimpulan));
  for (const f of kb.fakta) assert.ok(disimpulkan.has(f.kode), `fakta ${f.kode} tidak pernah disimpulkan`);
  for (const k of kb.kerusakan) assert.ok(disimpulkan.has(k.kode), `kerusakan ${k.kode} tidak pernah disimpulkan`);
});

test('basis pengetahuan: setiap kerusakan punya solusi, setiap gejala dipakai aturan', () => {
  for (const k of kb.kerusakan) assert.ok((kb.solusi.get(k.kode) ?? []).length >= 3, `${k.kode} solusi kurang dari 3`);
  const dipakai = new Set(kb.aturan.flatMap((r) => r.premis));
  for (const g of kb.gejala) assert.ok(dipakai.has(g.kode), `gejala ${g.kode} tidak dipakai aturan mana pun`);
});

test('basis pengetahuan: tidak ada siklus (fakta tidak bergantung pada dirinya sendiri)', () => {
  const sumber = new Map(); // kesimpulan -> premis dari semua aturan penyimpulnya
  for (const r of kb.aturan) sumber.set(r.kesimpulan, [...(sumber.get(r.kesimpulan) ?? []), ...r.premis]);
  const status = new Map();
  const dfs = (kode) => {
    if (status.get(kode) === 'selesai') return;
    assert.notEqual(status.get(kode), 'proses', `siklus terdeteksi di ${kode}`);
    status.set(kode, 'proses');
    for (const p of sumber.get(kode) ?? []) dfs(p);
    status.set(kode, 'selesai');
  };
  for (const kode of sumber.keys()) dfs(kode);
});

// ------------------------------------------------------------ penalaran
test('forward chaining berantai: G01+G09 -> F01 (iterasi 1) -> K01 (iterasi 2)', () => {
  const h = diagnose(kb, ['G01', 'G09', 'G02', 'G03']);
  assert.deepEqual(top(h), ['K01:80']);
  assert.deepEqual(
    h.jejak.map((j) => [j.iterasi, j.aturan]),
    [
      [1, 'R01'],
      [2, 'R02'],
    ]
  );
  assert.deepEqual(h.fakta_terbentuk.map((f) => f.kode), ['F01']);
});

test('tanpa premis fakta antara, aturan tidak terpicu (G02+G03 saja tidak cukup)', () => {
  const h = diagnose(kb, ['G02', 'G03']);
  assert.deepEqual(h.diagnosis, []);
});

test('beberapa aturan untuk kerusakan yang sama digabung dengan Certainty Factor', () => {
  // R26 (0,85) dan R29 (0,60) -> 0,85 + 0,60 * 0,15 = 0,94
  const h = diagnose(kb, ['G26', 'G28', 'G27', 'G29', 'G31']);
  assert.deepEqual(top(h), ['K05:94', 'K07:75']);
  // R29 langsung terpicu pada iterasi 1, R26 menunggu fakta F02 sehingga baru terpicu pada iterasi 2
  assert.deepEqual(h.diagnosis[0].aturan, ['R29', 'R26']);
  assert.equal(gabungCF(0.85, 0.6), 0.94);
});

test('hasil diurutkan menurut keyakinan: RAM (beep) di atas GPU', () => {
  assert.deepEqual(top(diagnose(kb, ['G06', 'G10', 'G05'])), ['K02:85', 'K03:60']);
});

test('satu gejala belum cukup: tidak ada diagnosis, tetapi ada petunjuk gejala lanjutan', () => {
  const h = diagnose(kb, ['G11']);
  assert.deepEqual(h.diagnosis, []);
  assert.ok(h.kandidat.length > 0);
  assert.ok(h.kandidat.every((c) => c.kurang.length > 0 && c.cocok < c.total));
});

test('kandidat tidak mengulang kerusakan yang sudah terdiagnosis', () => {
  const h = diagnose(kb, ['G12', 'G14', 'G13', 'G18']);
  const sudah = new Set(h.diagnosis.map((d) => d.kode));
  assert.ok(h.diagnosis.length > 0);
  for (const c of h.kandidat) assert.ok(!sudah.has(c.kode));
});

test('setiap aturan hanya terpicu satu kali dan urutan input tidak mengubah hasil', () => {
  const a = forwardChaining(['G20', 'G21', 'G26', 'G28'], kb);
  const b = forwardChaining(['G28', 'G26', 'G21', 'G20'], kb);
  const kodeAturan = a.jejak.map((j) => j.aturan);
  assert.equal(new Set(kodeAturan).size, kodeAturan.length);
  assert.deepEqual(a.diagnosis, b.diagnosis);
  // F02 (overheat) + G20 (BSOD) -> K13 melalui rantai 2 tingkat
  assert.ok(a.diagnosis.some((d) => d.kode === 'K13'));
});

test('gejala ganda diabaikan', () => {
  const h = forwardChaining(['G01', 'G01', 'G09', 'G02', 'G03'], kb);
  assert.deepEqual(h.gejala, ['G01', 'G09', 'G02', 'G03']);
});

test('hasil diagnose memuat nama, urgensi, dan solusi berurutan', () => {
  const [d] = diagnose(kb, ['G07', 'G18']).diagnosis;
  assert.equal(d.kode, 'K09');
  assert.equal(d.urgensi, 'tinggi');
  assert.ok(d.nama.length > 0 && d.solusi.length >= 3);
  assert.deepEqual(d.solusi.map((s) => s.urutan), d.solusi.map((_, i) => i + 1));
});
