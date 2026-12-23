import { cookies } from "next/headers";
import { LayarLink } from "@/components/layar-link";
import { TanpaTagihan } from "@/components/tanpa-tagihan";
import { bacaAkses } from "@/lib/server/cookie";
import { bacaTagihan, GalatTagihan } from "@/lib/server/tagihan-db";
import type { Potret } from "@/lib/tagihan";

/** Data pertama dibaca di server, sesuai akses yang dibawa browser. */
export async function Halaman({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const akses = bacaAkses(token, await cookies());
  let potret: Potret;
  try {
    potret = await bacaTagihan(akses);
  } catch (e) {
    if (e instanceof GalatTagihan) return <TanpaTagihan />;
    throw e;
  }
  return <LayarLink token={token} awal={potret} />;
}
