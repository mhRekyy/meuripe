import { formatRupiah } from "./rupiah";

/**
 * Link yang boleh dibagikan. Link kelola sengaja tidak ada di sini, dan bentuk
 * tokennya berbeda, jadi salah kirim token pun ditolak.
 */
export type LinkPesan = { jenis: "teman" | "tongkrongan"; token: string };

const PANJANG_NAMA = 40;

/** Membuka WhatsApp dengan pesan siap kirim. Penerimanya dipilih pengguna. */
export function linkWhatsApp(pesan: string): string {
  return `https://wa.me/?text=${encodeURIComponent(pesan)}`;
}

function alamat(asal: string, { jenis, token }: LinkPesan): string {
  if (!/^[A-Za-z0-9_-]{32}$/.test(token)) {
    throw new TypeError("Token link tidak sah untuk pesan");
  }
  switch (jenis) {
    case "teman":
      return `${asal}/t/${token}`;
    case "tongkrongan":
      return `${asal}/g/${token}`;
    default:
      throw new TypeError("Jenis link tidak sah untuk pesan");
  }
}

/** Nama diketik siapa saja, jadi tidak boleh membawa link atau baris palsu. */
export function namaUntukPesan(nama: string): string {
  const bersih = nama
    .replace(/[\s\p{Cc}\p{Zl}\p{Zp}]+/gu, " ")
    .replace(/\p{Cf}/gu, "")
    .replace(/[a-z][a-z0-9+.-]*:\/\/\S*/gi, "")
    .replace(/\bwww\.\S*/gi, "")
    .replace(/[\p{L}\d-]+(?:\.[\p{L}\d-]+)+(?::\d+)?[/?#]\S*/gu, "")
    .replace(/kelola_[\w-]*/gi, "")
    // Domain polos dibuat otomatis jadi tautan oleh WhatsApp.
    .replace(/\.(?=[\p{L}\d])/gu, ". ")
    .replace(/ +/g, " ")
    .trim();
  const huruf = [...bersih];
  if (huruf.length === 0) return "Teman";
  return huruf.length <= PANJANG_NAMA
    ? bersih
    : `${huruf.slice(0, PANJANG_NAMA - 1).join("").trimEnd()}…`;
}

export function pesanAjakan({
  asal,
  token,
  pembayar,
  total,
}: {
  asal: string;
  token: string;
  pembayar: string;
  total: number;
}): string {
  const link = alamat(asal, { jenis: "teman", token });
  return `${namaUntukPesan(pembayar)} sudah bayarin dulu ${formatRupiah(total)}. Isi pesananmu di sini ya: ${link}`;
}

export function pesanTongkrongan({
  asal,
  token,
}: {
  asal: string;
  token: string;
}): string {
  const link = alamat(asal, { jenis: "tongkrongan", token });
  return `Cek saldo dan tagihan tongkrongan kita di sini: ${link}`;
}

export type UtangPesan = {
  nama: string;
  nominal: number;
  /** Sudah dikurangi utang penerima ke orang ini di tagihan lain. */
  bersih: boolean;
};

export function pesanPengingat({
  asal,
  link,
  penerima,
  utang,
}: {
  asal: string;
  link: LinkPesan;
  penerima: string;
  utang: UtangPesan[];
}): string {
  const url = alamat(asal, link);
  const ke = namaUntukPesan(penerima);
  const baris = utang.map(({ nama, nominal, bersih }) => {
    const dari = namaUntukPesan(nama);
    const catatan = bersih ? ` (sudah dikurangi utang ${ke} ke ${dari})` : "";
    return `- ${dari}: ${formatRupiah(nominal)}${catatan}`;
  });
  const ajakan =
    link.jenis === "teman"
      ? "Kalau sudah ganti, tandai di sini ya"
      : "Rincian dan tanda sudah ganti ada di sini";
  return [
    `Halo, ini yang belum lunas ke ${ke}:`,
    ...baris,
    "",
    `${ajakan}: ${url}`,
  ].join("\n");
}
