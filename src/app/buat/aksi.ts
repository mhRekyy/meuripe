"use server";

import { cookies } from "next/headers";
import { bacaAksesTongkrongan, simpanKelola } from "@/lib/server/cookie";
import {
  aksesDariKelola,
  buatTagihan,
  GalatTagihan,
} from "@/lib/server/tagihan-db";
import { tambahTagihan } from "@/lib/server/tongkrongan-db";
import { skemaTagihanBaru } from "@/lib/server/validasi";

export type HasilBuat = { token: string } | { galat: "perlu-bukti" | "gagal" };

/** Tanpa token tongkrongan, tagihannya membuka tongkrongan baru. */
export async function buat(
  isi: unknown,
  tongkrongan?: unknown,
): Promise<HasilBuat> {
  const baru = skemaTagihanBaru.safeParse(isi);
  if (!baru.success) return { galat: "gagal" };
  const cookie = await cookies();
  try {
    if (tongkrongan !== undefined) {
      const { kelola, akses } = await tambahTagihan(
        bacaAksesTongkrongan(String(tongkrongan), cookie),
        baru.data,
      );
      simpanKelola(cookie, kelola, akses);
      return { token: akses.token };
    }
    const { token, kelola } = await buatTagihan(baru.data);
    const akses = await aksesDariKelola(kelola);
    if (akses) simpanKelola(cookie, kelola, akses);
    return { token };
  } catch (e) {
    if (e instanceof GalatTagihan && e.kode === "tidak-boleh") {
      return { galat: "perlu-bukti" };
    }
    console.error(e);
    return { galat: "gagal" };
  }
}
