# PRD: Meuripé

23 Desember 2026

## Ringkasan

Meuripé, dari kata bahasa Aceh untuk patungan, adalah aplikasi web yang membantu satu orang membayari pesanan semua teman di warkop, lalu menagih bagian masing-masing lewat satu link.

- **Masalah:** abang warkop menagih saat sebagian orang sedang sibuk atau main game. Yang sedang senggang akhirnya membayari dulu, tanpa struk dan tanpa catatan siapa pesan apa.
- **Solusi:** pembayar cukup mengetik total dan mengirim link ke grup WhatsApp. Teman mengisi pesanannya sendiri saat sudah sempat, tanpa daftar akun.
- **Pembeda:** aplikasi mencocokkan total dengan pesanan yang sudah diisi, jadi langsung terlihat berapa rupiah yang belum diakui siapa pun.

## Pengguna dan situasi

Kelompok 5-8 orang yang rutin nongkrong di warkop yang sama. Pembayar bergantian.

| Peran | Situasi | Kebutuhan |
| --- | --- | --- |
| Pembayar | Senggang saat abang menagih, bayar pakai QRIS atau cash | Selesai mencatat dengan cepat dan uangnya kembali |
| Teman yang dibayari | Sedang sibuk atau main game | Bisa mengisi pesanan nanti, tanpa daftar akun |

Abang warkop biasanya menagih dua kali: sebelum magrib dan saat mau tutup. Satu tongkrongan bisa punya dua tagihan dengan pembayar berbeda.

## Tujuan dan ukuran keberhasilan

Target awal, disesuaikan setelah uji coba.

| Tujuan | Ukuran | Target awal |
| --- | --- | --- |
| Pembayar cepat selesai | Waktu dari buka aplikasi sampai link terkirim | Maksimal 30 detik |
| Teman mau mengisi | Teman yang mengisi pesanan pada hari yang sama | Minimal 80% |
| Uang kembali | Tagihan yang lunas dalam 3 hari | Minimal 70% |
| Dipakai lagi | Kelompok yang membuat tagihan kedua dalam 14 hari | Minimal 40% |

## Alur utama

1. Abang warkop menagih.
2. Satu orang membayar semua.
3. Pembayar mengetik total dan mengirim link ke grup WhatsApp.
4. Teman membuka link, memilih nama, dan mengisi pesanannya kapan pun sempat.
5. Aplikasi mencocokkan jumlah pesanan dengan total. Kalau belum cocok, pembayar mengingatkan di grup.
6. Teman mengganti uang dan menandai "sudah ganti". Tidak perlu menunggu total cocok.
7. Pembayar mengonfirmasi lunas.

Contoh: Andi membayar Rp87.000 untuk empat orang.

| Orang | Pesanan | Status |
| --- | --- | --- |
| Andi (pembayar) | Rp18.000 | Tidak perlu mengganti |
| Budi | Rp23.000 | Berutang ke Andi |
| Citra | Rp15.000 | Berutang ke Andi |
| Dimas | Rp22.000 | Berutang ke Andi |
| Belum diakui | Rp9.000 | Muncul sebagai pengingat |

## Fitur versi 1

| Fitur | Selesai kalau |
| --- | --- |
| Buat tagihan | Pembayar bisa lanjut hanya dengan mengisi nama dan total |
| Bagikan link | Pembayar melihat isi pesan berisi link teman, lalu mengirimnya sendiri dari WhatsApp |
| Isi pesanan | Teman memilih nama, lalu menambah item dengan satu tap |
| Menu langganan | Nama dan harga item tersimpan untuk tagihan berikutnya di kelompok itu |
| Cek selisih | Sisa yang belum diakui atau kelebihan isi terlihat dan berubah otomatis |
| Status bayar | Teman menandai "sudah ganti", lalu pembayar mengonfirmasi lunas |
| Pengingat | Pembayar bisa mengirim pesan WhatsApp berisi nama dan nominal yang belum lunas, memakai saldo bersih kalau utangnya lintas tagihan |
| Saldo tongkrongan | Utang bersih antara dua orang dari semua tagihan yang belum lunas terlihat beserta rinciannya, dan penerima uang bisa mengonfirmasi pelunasannya |
| Saldo impas | Saldo Rp0 antara dua orang bisa ditutup sekaligus setelah keduanya setuju, dan rinciannya tetap tersimpan |
| Halaman depan | Pengunjung baru paham gunanya dan bisa mencoba contoh interaktif tanpa membuat tagihan |
| Tongkrongan terakhir | Beranda menawarkan "Buat tagihan di sini" untuk tongkrongan terakhir di browser itu |
| Link kelola | Pembayar bisa menyimpan link rahasianya, mengaktifkannya di HP lain, dan mengganti link yang bocor |

Pembayar juga bisa mengisikan pesanan teman yang tidak sempat membuka link.

## Batas versi 1

Tanpa login tidak ada pemulihan akses. Kalau link kelola hilang dan tidak ada lagi browser yang menyimpannya, tagihan orang itu tetap bisa dilihat, tetapi tidak bisa lagi dikonfirmasi, dihapus, atau ditambah atas namanya. Batas ini diterima untuk versi 1.

Akses pembayar berlaku per browser dan per alamat situs. Link yang terbuka di dalam WhatsApp bisa memakai browser yang berbeda, jadi pembayar perlu mengaktifkan link kelolanya di browser yang biasa dipakai. Mengganti alamat situs memutus semua akses yang tersimpan.

## Ditunda dari versi 1

Scan struk, QRIS otomatis, akun dan login, pajak/servis/diskon, satu item dibagi beberapa orang, dan mencatat pesanan sambil nongkrong.

## Aturan hitungan dan kasus khusus

Total yang dibayar ke abang warkop adalah patokan. Semua nominal disimpan sebagai rupiah bulat (integer).

Selisih = total dibayar - jumlah semua pesanan yang diisi

| Kasus | Perilaku aplikasi |
| --- | --- |
| Selisih lebih dari 0 | Tampilkan "Rp9.000 belum ada yang ngaku" |
| Selisih kurang dari 0 | Minta kelompok mengecek harga atau item ganda |
| Saldo dua orang Rp0 | Tetap terbuka sampai keduanya setuju menutup. Persetujuan batal kalau pesanannya berubah |
| Selisih tidak ketemu | Pembayar memilih: tanggung sendiri, bagi rata, atau bebankan ke satu orang |
| Harga menu berubah | Harga baru berlaku untuk tagihan berikutnya, tagihan lama tetap |
| Pesanan diubah setelah lunas | Status kembali ke "belum lunas" sebesar kekurangannya |
| Tagihan kedua di hari yang sama | Dibuat terpisah dengan pembayar sendiri |

## Risiko

| Risiko | Penanganan |
| --- | --- |
| Teman malas mengisi | Isi lewat tap menu, dan pembayar boleh mengisikan |
| Teman lupa pesanannya | Tampilkan selisih dan menu langganan sebagai pengingat |
| Orang lain membuka link | Link sulit ditebak, nomor rekening opsional, tagihan bisa dihapus |
| Link kelola bocor | Pemiliknya mengganti link, dan link lama langsung mati di semua HP lain |
| Link tongkrongan bocor | Siapa pun yang pernah bayarin bisa menggantinya. Semua link teman ikut mati dan perlu dibagikan ulang |
| Link teman atau tongkrongan tercatat di log hosting | Diterima untuk versi 1. Hanya pemilik proyek yang boleh membuka log, dan link bisa diganti. Link kelola tidak ikut tercatat |
| Orang luar menghabiskan jatah sambungan langsung | Diterima untuk versi 1. Isi tagihan tidak ikut terkirim, dan layar tetap mengecek perubahan tiap 30 detik |
| Teman salah pilih nama | Perubahan tercatat dan pembayar bisa memperbaiki |

## Teknologi

Next.js (React) dan TypeScript, Tailwind CSS, Supabase untuk database.

Tanpa tahap wireframe terpisah: tampilan dirancang langsung di kode, lalu diperbaiki dari hasil uji coba.
