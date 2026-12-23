# Meuripé

Bayarin dulu, beres belakangan.

Aplikasi web untuk mencatat dan menagih patungan di warkop lewat satu link. Detail produk ada di [docs/PRD.md](docs/PRD.md).

## Menjalankan

Butuh Node.js 26 dan Docker Desktop yang sudah menyala.

```bash
npm install
npm run db:start
```

Salin `.env.example` ke `.env.local`, lalu isi `PUBLISHABLE_KEY` dan `SECRET_KEY` dari:

```bash
npx supabase status -o env
```

Setelah itu:

```bash
npm run dev
```

Buka http://localhost:3000. Matikan database dengan `npm run db:stop`; isinya tetap tersimpan.
