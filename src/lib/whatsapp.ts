/** Membuka WhatsApp dengan pesan siap kirim. Penerimanya dipilih pengguna. */
export function linkWhatsApp(pesan: string): string {
  return `https://wa.me/?text=${encodeURIComponent(pesan)}`;
}

export function pesanAjakan(pembayar: string, link: string): string {
  return `${pembayar} sudah bayarin dulu. Isi pesananmu di sini ya: ${link}`;
}

export function pesanTongkrongan(link: string): string {
  return `Cek saldo dan tagihan tongkrongan kita di sini: ${link}`;
}
