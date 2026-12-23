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
import type { TongkronganTerakhir } from "@/lib/terakhir";

export type GalatBuat = "perlu-bukti" | "terlalu-banyak" | "gagal";

export type HasilBuat =
  | { token: string; tongkrongan?: TongkronganTerakhir }
  | { galat: GalatBuat };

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
      const { token, pembayarId, kelola } = await tambahTagihan(
        bacaAksesTongkrongan(String(tongkrongan), cookie),
        baru.data,
      );
      if (kelola) simpanKelola(cookie, pembayarId, kelola);
      return { token };
    }
    const { token, kelola } = await buatTagihan(baru.data);
    const akses = await aksesDariKelola(kelola);
    if (!akses) return { token };
    simpanKelola(cookie, akses.orangId, kelola);
    return {
      token,
      tongkrongan: { token: akses.tongkrongan, nama: akses.namaTongkrongan },
    };
  } catch (e) {
    if (e instanceof GalatTagihan && e.kode === "tidak-boleh") {
      return { galat: "perlu-bukti" };
    }
    if (e instanceof GalatTagihan && e.kode === "terlalu-banyak") {
      return { galat: "terlalu-banyak" };
    }
    console.error(e);
    return { galat: "gagal" };
  }
}
