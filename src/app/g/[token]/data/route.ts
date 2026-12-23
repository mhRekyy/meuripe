import type { NextRequest } from "next/server";
import { bacaAksesTongkrongan } from "@/lib/server/cookie";
import { bacaPerintah, jawab, jawabGalat } from "@/lib/server/jawab";
import { bacaTongkrongan, jalankanSaldo } from "@/lib/server/tongkrongan-db";
import { skemaPerintahSaldo } from "@/lib/server/validasi";

export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/g/[token]/data">,
) {
  const { token } = await params;
  try {
    return jawab(
      await bacaTongkrongan(bacaAksesTongkrongan(token, request.cookies)),
    );
  } catch (e) {
    return jawabGalat(e);
  }
}

export async function POST(
  request: NextRequest,
  { params }: RouteContext<"/g/[token]/data">,
) {
  const { token } = await params;
  const isi = await bacaPerintah(request, skemaPerintahSaldo);
  if ("tolak" in isi) return isi.tolak;
  try {
    const akses = bacaAksesTongkrongan(token, request.cookies);
    return jawab(await jalankanSaldo(akses, isi.perintah));
  } catch (e) {
    return jawabGalat(e);
  }
}
