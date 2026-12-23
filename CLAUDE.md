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

## Desain

Contoh hidup ada di `/gaya`. Token ada di `src/app/globals.css` dan `src/lib/gerak.ts`; jangan tulis nilai mentah di komponen.

- Konsep: netral dan tenang. Kuning berarti "belum beres", hanya untuk selisih yang belum diakui, dan hilang saat selisih beres.
- Font: Bricolage Grotesque untuk nama produk, judul, dan nominal besar. Plus Jakarta Sans untuk sisanya. Nominal memakai `tabular-nums`.
- Status selalu disertai teks. Teks di atas kuning memakai warna teks utama. Kontras minimal WCAG AA.
- HP satu kolom, jarak sisi 20px, aksi utama menempel di bawah. Desktop: isi pesanan di kiri, ringkasan di kanan, maksimal 960px.
- Pisahkan daftar dengan jarak dan garis tipis, bukan kartu. Tanpa bayangan, gradient, efek kaca, atau emoji sebagai ikon.
- Satu tombol utama per layar, tinggi 52px, label kata kerja. Area sentuh minimal 44px.
- Animasi 120-250ms, momen selisih beres dan semua lunas maksimal 600ms. Utamakan transform dan opacity, jangan menahan input, hormati `prefers-reduced-motion`, tanpa pantulan atau animasi berulang.

## Struktur

- `src/lib/hitungan.ts`: semua rumus uang. Komponen tidak boleh menghitung sendiri.
- `/isi` dan `/ringkasan` untuk pembayar. `/teman` untuk teman: hanya urusannya sendiri, tanpa selisih, total orang lain, atau kontrol pembayar. Sekarang masih pratinjau, nanti dibuka lewat link.
- `src/lib/tagihan.ts`: data sementara dan perubahannya. `src/lib/simpanan.ts` menyimpannya di sessionStorage sampai ada database.

## Next.js

Versi Next.js di proyek ini bisa berbeda dari yang kamu ketahui: API, konvensi, dan struktur file mungkin berubah. Sebelum menulis kode, baca panduan yang relevan di `node_modules/next/dist/docs/` dan perhatikan peringatan deprecation.

`AGENTS.md` dikelola otomatis oleh `next dev`. Jangan diedit; tulis aturan proyek di file ini.
