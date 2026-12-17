// Titik masuk server. Aplikasi berjalan mandiri tanpa n8n atau Docker.
import { openDatabase } from './db.js';
import { createApp } from './app.js';

const port = Number.parseInt(process.env.PORT, 10) || 3000;
const db = openDatabase();
const app = createApp({ db });

app.listen(port, () => {
  console.log(`Sistem Pakar Komputer berjalan di http://localhost:${port}`);
  console.log('Mode mandiri: mesin Forward Chaining + Certainty Factor + SQLite.');
});
