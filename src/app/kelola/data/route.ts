import type { NextRequest } from "next/server";
import { simpanKelola } from "@/lib/server/cookie";
import { bacaPerintah, jawab, jawabGalat } from "@/lib/server/jawab";
import { aksesDariKelola } from "@/lib/server/tagihan-db";
import { skemaKelola } from "@/lib/server/validasi";

/**
 * Token kelola hanya diterima di isi permintaan, tidak di alamat. "lihat" tidak
 * mengubah apa pun, dan akses baru aktif setelah tombolnya ditekan.
 */
export async function POST(request: NextRequest) {
  const isi = await bacaPerintah(request, skemaKelola);
  if ("tolak" in isi) return isi.tolak;
  const { jenis, token } = isi.perintah;
  try {
    const akses = await aksesDariKelola(token);
    if (!akses) return jawab({ kode: "tidak-ada" }, 404);
    if (jenis === "lihat") {
      return jawab({
        pembayar: akses.pembayar,
        namaTongkrongan: akses.namaTongkrongan,
      });
    }
    const jawaban = jawab({ tongkrongan: akses.tongkrongan });
    simpanKelola(jawaban.cookies, akses.orangId, token);
    return jawaban;
  } catch (e) {
    return jawabGalat(e);
  }
}
