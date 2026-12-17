import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { openDatabase } from '../src/db.js';
import { createApp } from '../src/app.js';

let server;
let base;
const listen = (srv) => new Promise((resolve) => srv.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${srv.address().port}`)));
const post = (path, body) => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

before(async () => {
  server = http.createServer(createApp({ db: openDatabase(':memory:') }));
  base = await listen(server);
});
after(() => server.close());

test('health menyatakan mesin Forward Chaining dan SQLite aktif tanpa layanan eksternal', async () => {
  const data = await (await fetch(base + '/api/health')).json();
  assert.deepEqual(data, { ok: true, mesin: 'Forward Chaining', database: 'SQLite', mode: 'lokal' });
});

test('gejala dikelompokkan dalam lima kategori dan berjumlah 40', async () => {
  const data = await (await fetch(base + '/api/gejala')).json();
  assert.equal(data.length, 5);
  assert.equal(data.reduce((n, k) => n + k.gejala.length, 0), 40);
});

test('diagnosa menjalankan forward chaining, memberi penjelasan, dan menyimpan riwayat', async () => {
  const res = await post('/api/diagnosa', { gejala: ['G01', 'G09', 'G02', 'G03'] });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.diagnosis[0].kode, 'K01');
  assert.equal(data.mode, 'lokal');
  assert.equal(data.sumber_penjelasan, 'template');
  assert.ok(data.riwayat_id > 0);
  const daftar = await (await fetch(base + '/api/riwayat')).json();
  assert.equal(daftar.length, 1);
});

test('validasi gejala menolak input kosong dan kode tidak dikenal', async () => {
  for (const body of [{ gejala: [] }, { gejala: ['G01', 'X99'] }, {}]) {
    const res = await post('/api/diagnosa', body);
    assert.equal(res.status, 400);
    assert.ok((await res.json()).galat);
  }
});

test('tanya-jawab lokal memberikan panduan berdasarkan hasil inferensi', async () => {
  const res = await post('/api/tanya', { gejala: ['G07', 'G18'], pertanyaan: 'Bagaimana?' });
  const data = await res.json();
  assert.equal(data.mode, 'lokal');
  assert.match(data.jawaban, /Harddisk atau SSD/);
  assert.equal((await post('/api/tanya', { gejala: ['G07'], pertanyaan: '   ' })).status, 400);
});

test('basis pengetahuan memuat 39 aturan', async () => {
  const kb = await (await fetch(base + '/api/kb')).json();
  assert.equal(kb.ringkasan.aturan, 39);
  assert.equal(kb.aturan.length, 39);
});

test('riwayat dapat dibuka dan dihapus', async () => {
  const hasil = await (await post('/api/diagnosa', { gejala: ['G06', 'G10', 'G05'] })).json();
  const detail = await (await fetch(`${base}/api/riwayat/${hasil.riwayat_id}`)).json();
  assert.equal(detail.diagnosis[0].kode, 'K02');
  assert.equal((await fetch(base + '/api/riwayat', { method: 'DELETE' })).status, 204);
  assert.equal((await (await fetch(base + '/api/riwayat')).json()).length, 0);
});
