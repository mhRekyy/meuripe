import type { NextRequest } from "next/server";
import { jawab, jawabGalat } from "@/lib/server/jawab";
import { bacaTongkrongan } from "@/lib/server/tongkrongan-db";
import { tongkronganPembayar } from "@/lib/server/tongkrongan-pembayar";
import { susunPengingat } from "@/lib/tongkrongan";

/** Isi pengingat memakai saldo bersih, jadi perlu melihat semua tagihan. */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/t/[token]/pengingat">,
) {
  const { token } = await params;
  try {
    const akses = await tongkronganPembayar(request, token);
    if (!akses) return jawab({ kode: "tidak-boleh" }, 403);
    const { tongkrongan, orangId } = akses;
    const { data } = await bacaTongkrongan({ token: tongkrongan, bukti: [] });
    return jawab({ pengingat: susunPengingat(data, tongkrongan, orangId) });
  } catch (e) {
    return jawabGalat(e);
  }
}
