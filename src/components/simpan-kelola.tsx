"use client";

import { useState } from "react";
import { tandaiTersimpan, useSudahTersimpan } from "@/lib/terakhir";
import { Panel } from "./panel";
import { tautanTeks, TombolLuar } from "./tombol";

/** Menjelaskan bahwa link kelola rahasia sebelum pemiliknya menyimpannya. */
export function PanelSimpanKelola({
  orangId,
  buka,
  baruDiganti = false,
  onTutup,
}: {
  orangId: string;
  buka: boolean;
  baruDiganti?: boolean;
  onTutup: () => void;
}) {
  return (
    <Panel
      judul={baruDiganti ? "Simpan link yang baru" : "Simpan link kelola"}
      buka={buka}
      onTutup={onTutup}
    >
      <div className="mb-6 grid gap-3">
        {baruDiganti && (
          <p>Link kelola yang lama sudah mati. Simpan penggantinya sekarang.</p>
        )}
        <p>
          <strong className="font-semibold">Link ini rahasia, seperti kunci.</strong>{" "}
          Siapa pun yang membukanya bisa mengonfirmasi lunas dan menghapus tagihan
          atas namamu. Kirim ke dirimu sendiri, jangan ke grup.
        </p>
        <p className="text-sekunder">
          Untuk pindah HP atau browser, buka link itu di sana lalu tekan
          &quot;Aktifkan di browser ini&quot;. Kalau link ini hilang, aksesnya
          tidak bisa dipulihkan.
        </p>
      </div>
      <TombolLuar
        href={`/kelola/simpan?orang=${orangId}`}
        className="w-full"
        onClick={() => {
          tandaiTersimpan(orangId, true);
          onTutup();
        }}
      >
        Kirim ke WhatsApp sendiri
      </TombolLuar>
    </Panel>
  );
}

/** Berhenti muncul di browser ini setelah pembayar mengirim linknya. */
export function IngatkanSimpan({ orangId }: { orangId: string }) {
  const tersimpan = useSudahTersimpan(orangId);
  const [buka, setBuka] = useState(false);
  return (
    <>
      {!tersimpan && (
        <div className="mt-4">
          <p className="text-kecil text-sekunder">
            Kamu bisa mengelola tagihan ini hanya dari browser ini. Simpan link
            kelolamu supaya aksesnya tidak hilang.
          </p>
          <button
            type="button"
            className={tautanTeks}
            onClick={() => setBuka(true)}
          >
            Simpan link kelola
          </button>
        </div>
      )}
      <PanelSimpanKelola
        orangId={orangId}
        buka={buka}
        onTutup={() => setBuka(false)}
      />
    </>
  );
}
