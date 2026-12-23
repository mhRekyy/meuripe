# Meuripé

Aplikasi web yang membantu satu orang membayari pesanan semua teman di warkop, lalu menagih bagian masing-masing lewat satu link. Teman mengisi pesanannya sendiri tanpa daftar akun. Tagline: "Bayarin dulu, beres belakangan."

Sumber kebutuhan produk: `docs/PRD.md`. Baca sebelum mengerjakan fitur.

## Nama

- "Meuripé" (dengan aksen) di semua teks yang dilihat pengguna.
- "meuripe" (tanpa aksen) untuk package, repo, dan URL.

## Perintah

- `npm run dev`: jalankan aplikasi di http://localhost:3000
- `npm run lint`: periksa kode
- `npm test`: jalankan tes sekali
- `npm run build`: build produksi, termasuk cek tipe TypeScript

## Aturan

- UI berbahasa Indonesia santai, mobile-first mulai lebar 360px.
- Semua uang disimpan sebagai integer rupiah. Jangan pakai pecahan.
- Jangan menambah fitur di luar "Fitur versi 1" di PRD tanpa bertanya dulu.
- Jalankan lint, test, dan build sebelum bilang selesai. Ketiganya harus lolos.
- Jangan commit file `.env`.

## Next.js

Versi Next.js di proyek ini bisa berbeda dari yang kamu ketahui: API, konvensi, dan struktur file mungkin berubah. Sebelum menulis kode, baca panduan yang relevan di `node_modules/next/dist/docs/` dan perhatikan peringatan deprecation.

`AGENTS.md` dikelola otomatis oleh `next dev`. Jangan diedit; tulis aturan proyek di file ini.
