"use client";

import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { KonteksTagihan, useTagihan } from "@/lib/pakai-tagihan";
import { ringkas, type DataTagihan, type Potret } from "@/lib/tagihan";
import { IsiPesanan } from "./isi-pesanan";
import { IsiRingkasan } from "./isi-ringkasan";
import { LayarTeman } from "./layar-teman";
import { TanpaTagihan } from "./tanpa-tagihan";

/** Satu alamat untuk semua: isinya mengikuti hak yang dibawa browser. */
export function LayarLink({ token, awal }: { token: string; awal: Potret }) {
  const { keadaan, toko } = useTagihan(token, awal);
  const konteks = useMemo(() => ({ token, toko }), [token, toko]);
  const { potret, galat, aktifId } = keadaan;
  if (!potret) return <TanpaTagihan />;

  return (
    <KonteksTagihan value={konteks}>
      {galat && (
        <div
          role="alert"
          className="sticky top-0 z-20 border-b border-garis bg-latar"
        >
          <div className="mx-auto flex max-w-[60rem] items-center justify-between gap-4 px-sisi py-2 text-kecil">
            <p className="text-error">{galat}</p>
            <button
              type="button"
              className="tekan min-h-sentuh shrink-0 font-semibold underline underline-offset-4"
              onClick={toko.tutupGalat}
            >
              Tutup
            </button>
          </div>
        </div>
      )}
      {potret.peran === "pembayar" ? (
        <LayarPembayar tagihan={potret.data} aktifId={aktifId} />
      ) : (
        <LayarTeman data={potret.data} />
      )}
    </KonteksTagihan>
  );
}

/** HP: satu bagian per layar. Desktop: isi pesanan dan ringkasan berdampingan. */
function LayarPembayar({
  tagihan,
  aktifId,
}: {
  tagihan: DataTagihan;
  aktifId?: string;
}) {
  const diRingkasan = usePathname().endsWith("/ringkasan");
  const ringkasan = ringkas(tagihan);
  const tersembunyi = "hidden lg:flex";
  return (
    <main className="mx-auto flex w-full max-w-[36rem] flex-1 flex-col px-sisi lg:grid lg:max-w-[60rem] lg:grid-cols-2 lg:gap-16">
      <section
        aria-label="Isi pesanan"
        className={`min-w-0 flex-1 flex-col ${diRingkasan ? tersembunyi : "flex"}`}
      >
        <IsiPesanan tagihan={tagihan} ringkasan={ringkasan} aktifId={aktifId} />
      </section>
      <section
        aria-label="Ringkasan"
        className={`min-w-0 flex-1 flex-col lg:sticky lg:top-0 lg:self-start lg:pt-14 lg:pb-8 ${diRingkasan ? "flex" : tersembunyi}`}
      >
        <IsiRingkasan tagihan={tagihan} ringkasan={ringkasan} />
      </section>
    </main>
  );
}
