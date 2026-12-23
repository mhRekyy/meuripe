import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  bacaAkses,
  COOKIE_KELOLA,
  COOKIE_SAYA,
  setelanCookie,
} from "@/lib/server/cookie";
import {
  bacaTagihan,
  GalatTagihan,
  jalankan,
  type KodeGalat,
} from "@/lib/server/tagihan-db";
import { skemaPerintah } from "@/lib/server/validasi";

const statusHttp: Record<KodeGalat, number> = {
  "tidak-ada": 404,
  "tidak-boleh": 403,
  "nama-ada": 409,
  berubah: 409,
  "terlalu-banyak": 422,
};

const UKURAN_MAKSIMAL = 2_000;

function jawab(isi: object, status = 200) {
  return NextResponse.json(isi, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function jawabGalat(e: unknown) {
  if (e instanceof GalatTagihan) {
    return jawab({ kode: e.kode }, statusHttp[e.kode]);
  }
  console.error(e);
  return jawab({ kode: "gagal" }, 500);
}

export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/t/[token]/data">,
) {
  const { token } = await params;
  try {
    return jawab(await bacaTagihan(bacaAkses(token, request.cookies)));
  } catch (e) {
    return jawabGalat(e);
  }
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

export async function POST(
  request: NextRequest,
  { params }: RouteContext<"/t/[token]/data">,
) {
  const { token } = await params;
  if (!dariSitusIni(request)) return jawab({ kode: "tidak-boleh" }, 403);

  const teks = await request.text();
  const perintah = skemaPerintah.safeParse(
    teks.length <= UKURAN_MAKSIMAL ? bacaJson(teks) : undefined,
  );
  if (!perintah.success) return jawab({ kode: "tidak-valid" }, 400);

  const akses = bacaAkses(token, request.cookies);
  try {
    const hasil = await jalankan(akses, perintah.data);
    const jawaban = jawab(hasil?.potret ?? { terhapus: true });
    const setelan = setelanCookie(token);
    if (!hasil) {
      jawaban.cookies.set(COOKIE_KELOLA, "", { ...setelan, maxAge: 0 });
      jawaban.cookies.set(COOKIE_SAYA, "", { ...setelan, maxAge: 0 });
    } else if ((hasil.sayaId || undefined) !== akses.sayaId) {
      jawaban.cookies.set(COOKIE_SAYA, hasil.sayaId ?? "", {
        ...setelan,
        ...(hasil.sayaId ? {} : { maxAge: 0 }),
      });
    }
    return jawaban;
  } catch (e) {
    return jawabGalat(e);
  }
}
