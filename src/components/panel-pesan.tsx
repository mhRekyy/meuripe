"use client";

import { linkWhatsApp } from "@/lib/whatsapp";
import { Panel } from "./panel";
import { TombolLuar } from "./tombol";

/** Memperlihatkan isi pesan. Penerima dan pengirimannya di tangan pengguna. */
export function PanelPesan({
  judul,
  pesan,
  kosong = "Menyiapkan pesan...",
  buka,
  onTutup,
}: {
  judul: string;
  pesan: string | null;
  /** Ditampilkan selama belum ada pesan. */
  kosong?: string;
  buka: boolean;
  onTutup: () => void;
}) {
  return (
    <Panel judul={judul} buka={buka} onTutup={onTutup}>
      {pesan === null ? (
        <p className="mb-4 text-sekunder" role="status">
          {kosong}
        </p>
      ) : (
        <>
          <p className="mb-2 text-kecil text-sekunder">
            Isi pesannya. Kamu pilih penerima dan mengirimnya di WhatsApp.
          </p>
          <p className="mb-6 rounded-tombol border border-garis-input p-4 whitespace-pre-wrap wrap-anywhere">
            {pesan}
          </p>
          <TombolLuar
            href={linkWhatsApp(pesan)}
            className="w-full"
            onClick={onTutup}
          >
            Buka WhatsApp
          </TombolLuar>
        </>
      )}
    </Panel>
  );
}
