"use client";

import { useSimpanan } from "@/lib/simpanan";
import { ringkas } from "@/lib/tagihan";
import { IsiPesanan } from "./isi-pesanan";
import { IsiRingkasan } from "./isi-ringkasan";
import { TanpaTagihan } from "./tanpa-tagihan";

/** HP: satu bagian per layar. Desktop: isi pesanan dan ringkasan berdampingan. */
export function LayarTagihan({ aktif }: { aktif: "isi" | "ringkasan" }) {
  const simpanan = useSimpanan();
  if (!simpanan) return null;

  const ringkasan = ringkas(simpanan);
  if (!simpanan.tagihan || !ringkasan) {
    return <TanpaTagihan />;
  }

  const isi = { menu: simpanan.menu, tagihan: simpanan.tagihan, ringkasan };
  const tersembunyi = "hidden lg:flex";
  return (
    <main className="mx-auto flex w-full max-w-[36rem] flex-1 flex-col px-sisi lg:grid lg:max-w-[60rem] lg:grid-cols-2 lg:gap-16">
      <section
        aria-label="Isi pesanan"
        className={`min-w-0 flex-1 flex-col ${aktif === "isi" ? "flex" : tersembunyi}`}
      >
        <IsiPesanan {...isi} />
      </section>
      <section
        aria-label="Ringkasan"
        className={`min-w-0 flex-1 flex-col lg:sticky lg:top-0 lg:self-start lg:pt-14 lg:pb-8 ${aktif === "ringkasan" ? "flex" : tersembunyi}`}
      >
        <IsiRingkasan {...isi} simpanan={simpanan} />
      </section>
    </main>
  );
}
