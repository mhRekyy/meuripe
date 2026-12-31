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
- `npm run db:start` / `npm run db:stop`: Supabase lokal, butuh Docker Desktop
- `npm run test:db`: tes database di Supabase lokal. Wajib kalau mengubah `supabase/` atau `src/lib/server/`

## Aturan

- UI berbahasa Indonesia santai, mobile-first mulai lebar 360px.
- Semua uang disimpan sebagai integer rupiah. Jangan pakai pecahan.
- Jangan menambah fitur di luar "Fitur versi 1" di PRD tanpa bertanya dulu.
- Jalankan lint, test, dan build sebelum bilang selesai. Ketiganya harus lolos.
- Jangan commit file `.env`.

## Desain

Contoh hidup ada di `/gaya` (hanya saat `npm run dev`). Token ada di `src/app/globals.css` dan `src/lib/gerak.ts`; jangan tulis nilai mentah di komponen.

- Konsep: netral dan tenang. Kuning berarti "belum beres", hanya untuk selisih yang belum diakui, dan hilang saat selisih beres.
- Font: Bricolage Grotesque untuk nama produk, judul, dan nominal besar. Plus Jakarta Sans untuk sisanya. Nominal memakai `tabular-nums`.
- Status selalu disertai teks. Teks di atas kuning memakai warna teks utama. Kontras minimal WCAG AA.
- HP satu kolom, jarak sisi 20px, aksi utama menempel di bawah. Desktop: isi pesanan di kiri, ringkasan di kanan, maksimal 960px.
- Pisahkan daftar dengan jarak dan garis tipis, bukan kartu. Tanpa bayangan, gradient, efek kaca, atau emoji sebagai ikon.
- Satu tombol utama per layar, tinggi 52px, label kata kerja. Area sentuh minimal 44px.
- Animasi 120-250ms, momen selisih beres dan semua lunas maksimal 600ms. Utamakan transform dan opacity, jangan menahan input, hormati `prefers-reduced-motion`, tanpa pantulan atau animasi berulang.

## Struktur

- `src/lib/hitungan.ts`: semua rumus uang. Komponen tidak boleh menghitung sendiri.
- `/`: halaman depan. Contoh interaktifnya di `src/components/beranda/` memakai komponen dan rumus aplikasi, tanpa menyentuh database.
- `/t/<token>`: link teman. Browser yang membawa cookie kelola melihat layar pembayar, yang lain hanya melihat urusannya sendiri, tanpa selisih, total orang lain, atau kontrol pembayar.
- `/kelola#<token>`: link kelola, satu per pembayar per tongkrongan. Membukanya tidak memberi akses sebelum "Aktifkan di browser ini" ditekan, lalu token masuk ke cookie httpOnly. Token ada setelah `#` supaya tidak sampai ke server, log, referrer, atau pratinjau. Hanya halaman ini yang JavaScript-nya boleh memegang token, di memori saja, dan menyalinnya hanya saat pengguna menekan "Salin link"; jangan pasang analytics di sini.
- `/g/<token>`: link tongkrongan. Semua tagihan, saldo antar dua orang, dan tagihan berikutnya. Link teman tidak boleh membocorkannya.
- `src/lib/tongkrongan.ts`: menyusun saldo, rincian, dan isi pengingat dari semua tagihan.
- `src/lib/whatsapp.ts`: semua pesan untuk orang lain. Hanya menerima link teman atau tongkrongan dan membuat URL-nya sendiri. Satu-satunya pesan berisi link kelola ada di `src/lib/server/pesan-kelola.ts`, untuk disimpan pemiliknya.
- `src/lib/terakhir.ts`: link terakhir di browser. Token kelola tidak boleh disimpan di sini.
- `src/lib/tagihan.ts`: bentuk data, perubahan, dan penyaringan data untuk teman. `src/lib/toko-tagihan.ts`: isi tagihan di browser, tap langsung terlihat lalu dikirim berurutan.
- `src/lib/server/`: satu-satunya jalan ke database. Semua input divalidasi di `validasi.ts`.
- `supabase/migrations/`: skema. Migrasi yang sudah masuk `main` jangan diubah, buat yang baru.

## Data dan keamanan

- RLS aktif tanpa policy, dan hak `anon` dicabut. Tabel baru harus sama. Browser hanya memakai publishable key untuk sinyal Realtime yang berisi nomor versi, bukan isi data.
- `SUPABASE_SECRET_KEY` hanya dibaca `src/lib/server/supabase.ts`.
- Perubahan jumlah dikirim sebagai selisih (+1, -1), bukan jumlah akhir. Setiap fungsi database mengunci tongkrongan dulu.
- Pelunasan saldo dicatat di `pelunasan`, tagihan asalnya tidak diubah. Hanya penerima uang yang bisa mengonfirmasi, dibuktikan dengan link kelola miliknya. Saldo impas butuh persetujuan kedua pihak. Karena itu, tagihan baru atas nama yang pernah jadi pembayar wajib membawa bukti yang sama.
- `tagihan_menu` menyimpan harga saat itu. Perubahan di `menu` hanya berlaku untuk tagihan berikutnya.

## Online

Langkah memasang di Vercel dan Supabase ada di `docs/ONLINE.md`. `.env.local` selalu mengarah ke database lokal; kunci online hanya diisi di Vercel. Region ada di `vercel.json` dan harus sama dengan lokasi database.

## Next.js

Versi Next.js di proyek ini bisa berbeda dari yang kamu ketahui: API, konvensi, dan struktur file mungkin berubah. Sebelum menulis kode, baca panduan yang relevan di `node_modules/next/dist/docs/` dan perhatikan peringatan deprecation.

`AGENTS.md` dikelola otomatis oleh `next dev`. Jangan diedit; tulis aturan proyek di file ini.
