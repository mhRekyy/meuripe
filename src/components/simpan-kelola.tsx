"use client";

import { Panel } from "./panel";
import { TombolLuar } from "./tombol";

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
          Untuk pindah HP, buka link itu di HP baru lalu tekan &quot;Aktifkan di
          HP ini&quot;. Kalau link ini hilang, aksesnya tidak bisa dipulihkan.
        </p>
      </div>
      <TombolLuar
        href={`/kelola/simpan?orang=${orangId}`}
        className="w-full"
        onClick={onTutup}
      >
        Kirim ke WhatsApp sendiri
      </TombolLuar>
    </Panel>
  );
}
