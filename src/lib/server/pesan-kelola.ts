import "server-only";
import { namaUntukPesan } from "../whatsapp";
import type { AksesKelola } from "./tagihan-db";

/**
 * Satu-satunya pesan yang memuat link kelola, untuk disimpan pemiliknya sendiri.
 * Token ditaruh setelah "#" supaya tidak ikut terkirim ke server saat dibuka.
 */
export function pesanSimpanKelola(
  asal: string,
  kelola: string,
  { pembayar, namaTongkrongan }: AksesKelola,
): string {
  return [
    `Link kelola Meuripé atas nama ${namaUntukPesan(pembayar)}, ${namaUntukPesan(namaTongkrongan)}.`,
    "RAHASIA, jangan kirim ke grup. Siapa pun yang membukanya bisa mengonfirmasi lunas dan menghapus tagihan atas namamu.",
    "",
    `${asal}/kelola#${kelola}`,
  ].join("\n");
}
