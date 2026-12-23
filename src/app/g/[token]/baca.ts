import { cookies } from "next/headers";
import { bacaAksesTongkrongan } from "@/lib/server/cookie";
import { GalatTagihan } from "@/lib/server/tagihan-db";
import { bacaTongkrongan } from "@/lib/server/tongkrongan-db";
import type { PotretTongkrongan } from "@/lib/tongkrongan";

/** `null` kalau linknya salah. */
export async function bacaHalaman(
  token: string,
): Promise<PotretTongkrongan | null> {
  const akses = bacaAksesTongkrongan(token, await cookies());
  try {
    return await bacaTongkrongan(akses);
  } catch (e) {
    if (e instanceof GalatTagihan) return null;
    throw e;
  }
}
