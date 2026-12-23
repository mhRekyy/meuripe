"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { BilahAksi } from "@/components/bilah-aksi";
import { KolomInput, KolomRupiah } from "@/components/kolom-input";
import { Tombol } from "@/components/tombol";
import { ingatTongkrongan } from "@/lib/terakhir";
import { buat, type GalatBuat } from "./aksi";

export function FormTagihan({
  tongkrongan,
  namaAwal = "",
  pilihan = [],
}: {
  /** Token tongkrongan, kalau tagihannya masuk ke yang sudah ada. */
  tongkrongan?: string;
  namaAwal?: string;
  /** Nama yang bisa dipilih dengan satu tap. */
  pilihan?: string[];
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [nama, setNama] = useState(namaAwal);
  const [total, setTotal] = useState<number | null>(null);
  const [infoBayar, setInfoBayar] = useState("");
  const [diperiksa, setDiperiksa] = useState(false);
  const [galat, setGalat] = useState<GalatBuat>();
  const [menyimpan, mulaiSimpan] = useTransition();

  const namaKosong = nama.trim() === "";
  const totalKosong = !total;

  function kirim(e: FormEvent) {
    e.preventDefault();
    if (namaKosong || totalKosong) {
      setDiperiksa(true);
      const kolom = namaKosong ? "nama" : "total";
      form.current?.querySelector<HTMLInputElement>(`[name=${kolom}]`)?.focus();
      return;
    }
    if (menyimpan) return;
    setGalat(undefined);
    mulaiSimpan(async () => {
      const hasil = await buat({ nama, total, infoBayar }, tongkrongan).catch(
        () => ({ galat: "gagal" as const }),
      );
      if ("token" in hasil) {
        if (hasil.tongkrongan) ingatTongkrongan(hasil.tongkrongan);
        router.push(`/t/${hasil.token}`);
      } else setGalat(hasil.galat);
    });
  }

  return (
    <form ref={form} onSubmit={kirim} noValidate className="flex flex-1 flex-col">
      <div className="grid gap-6">
        {pilihan.length > 0 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Pilih nama">
            {pilihan.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={n === nama}
                className={`tekan min-h-sentuh max-w-full truncate rounded-full border px-4 font-medium ${n === nama ? "border-teks bg-tekan font-semibold" : "border-garis"}`}
                onClick={() => setNama(n)}
              >
                {n}
              </button>
            ))}
          </div>
        )}
        <KolomInput
          name="nama"
          label="Nama pembayar"
          placeholder="Andi"
          autoComplete="off"
          maxLength={60}
          value={nama}
          onChange={({ target }) => setNama(target.value)}
          error={diperiksa && namaKosong ? "Isi nama yang bayarin." : undefined}
        />
        <KolomRupiah
          name="total"
          label="Total dibayar"
          placeholder="87.000"
          nilai={total}
          onNilai={setTotal}
          error={
            diperiksa && totalKosong ? "Isi total lebih dari Rp0." : undefined
          }
        />
        <KolomInput
          name="info"
          label="Info pembayaran (opsional)"
          placeholder="Nomor rekening atau e-wallet"
          autoComplete="off"
          maxLength={120}
          value={infoBayar}
          onChange={({ target }) => setInfoBayar(target.value)}
        />
        {galat && (
          <p className="text-kecil text-error" role="alert">
            {galat === "perlu-bukti"
              ? `${nama.trim()} sudah pernah bayarin. Aktifkan link kelola miliknya di browser ini dulu, lalu coba lagi.`
              : galat === "terlalu-banyak"
                ? "Tongkrongan ini sudah penuh untuk hari ini. Coba lagi besok."
                : "Tagihannya belum tersimpan. Cek koneksimu, lalu coba lagi."}
          </p>
        )}
      </div>
      <BilahAksi className="sm:mt-6">
        <Tombol type="submit" className="w-full" aria-busy={menyimpan}>
          {menyimpan ? "Menyimpan..." : "Buat tagihan"}
        </Tombol>
      </BilahAksi>
    </form>
  );
}
