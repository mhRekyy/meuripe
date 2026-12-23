import "server-only";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { GalatTagihan, type KodeGalat } from "./tagihan-db";

const statusHttp: Record<KodeGalat, number> = {
  "tidak-ada": 404,
  "tidak-boleh": 403,
  "nama-ada": 409,
  berubah: 409,
  terhalang: 409,
  "sudah-dilunasi": 409,
  "terlalu-banyak": 422,
};

const UKURAN_MAKSIMAL = 2_000;

export function jawab(isi: object, status = 200) {
  return NextResponse.json(isi, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function jawabGalat(e: unknown) {
  if (e instanceof GalatTagihan) {
    return jawab({ kode: e.kode }, statusHttp[e.kode]);
  }
  console.error(e);
  return jawab({ kode: "gagal" }, 500);
}

/** Situs lain tidak boleh mengirim perubahan memakai cookie pengguna. */
function dariSitusIni(request: NextRequest) {
  const asal = request.headers.get("origin");
  return (
    asal !== null &&
    URL.canParse(asal) &&
    new URL(asal).host === request.headers.get("host") &&
    request.headers.get("content-type") === "application/json"
  );
}

function bacaJson(teks: string): unknown {
  try {
    return JSON.parse(teks);
  } catch {
    return undefined;
  }
}

/** Isi permintaan yang sudah divalidasi, atau jawaban penolakannya. */
export async function bacaPerintah<T>(
  request: NextRequest,
  skema: z.ZodType<T>,
): Promise<{ perintah: T } | { tolak: NextResponse }> {
  if (!dariSitusIni(request)) {
    return { tolak: jawab({ kode: "tidak-boleh" }, 403) };
  }
  const teks = await request.text();
  const hasil = skema.safeParse(
    teks.length <= UKURAN_MAKSIMAL ? bacaJson(teks) : undefined,
  );
  return hasil.success
    ? { perintah: hasil.data }
    : { tolak: jawab({ kode: "tidak-valid" }, 400) };
}
