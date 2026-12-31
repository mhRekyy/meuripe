# Memasang Meuripé online

Kerjakan berurutan. Kunci hanya diisi di Vercel, jangan di chat, Git, atau `.env.local`.

## 1. Alamat

Pilih alamat tetap sebelum dipakai sungguhan. Akses pembayar tersimpan per alamat, jadi pindah dari `vercel.app` ke domain sendiri memutus semua akses.

## 2. Supabase

1. Buat dua proyek di region Singapura (`ap-southeast-1`): `meuripe-dev` untuk uji coba, dan satu lagi untuk data asli.
2. Hubungkan ke `meuripe-dev`, lalu lihat dulu migration yang akan dijalankan:

   ```bash
   npx supabase login
   npx supabase link
   npx supabase db push --remote --dry-run
   ```

3. Pastikan nama proyeknya benar, lalu jalankan `npx supabase db push --remote`. Tanpa `--remote`, perintah ini mengarah ke database lokal.
4. Di pengaturan Realtime, biarkan "Allow public access" menyala. Sinyalnya hanya berisi nomor versi.

Paket gratis menjeda proyek yang sepi dan membatasi 200 sambungan bersamaan.

## 3. Vercel

Isi tiga variabel dari `.env.example`. Nilai `meuripe-dev` untuk Preview, nilai proyek data asli untuk Production. `SUPABASE_SECRET_KEY` ditandai sebagai rahasia. Variabel berawalan `NEXT_PUBLIC_` ikut dibekukan saat build, jadi deploy ulang setelah mengubahnya.

Region sudah diatur ke Singapura (`sin1`) di `vercel.json`.

## 4. Pembatasan request

Di Vercel, buka Firewall dan buat satu aturan rate limit:

- Kondisi: Method sama dengan `POST`
- Kunci: alamat IP
- Batas awal: 300 request per 60 detik
- Tindakan: tolak dengan status 429

Batasnya sengaja longgar karena satu warkop bisa berbagi satu IP. Mulai dengan mode mencatat saja kalau tersedia, lalu turunkan kalau perlu.

## 5. Uji sebelum dibagikan

- Buat tagihan di HP, kirim link teman ke WhatsApp, lalu buka dari HP lain.
- Pastikan perubahan muncul di HP pertama tanpa refresh.
- Buka link kelola dari dalam WhatsApp di iPhone dan Android. Coba "Salin link", lalu aktifkan di browser biasa.
- Pastikan `/gaya` tidak bisa dibuka.
