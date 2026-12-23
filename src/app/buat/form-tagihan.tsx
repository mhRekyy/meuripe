"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { BilahAksi } from "@/components/bilah-aksi";
import { KolomInput, KolomRupiah } from "@/components/kolom-input";
import { Tombol } from "@/components/tombol";
import { buat } from "./aksi";

export function FormTagihan() {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [nama, setNama] = useState("");
  const [total, setTotal] = useState<number | null>(null);
  const [infoBayar, setInfoBayar] = useState("");
  const [diperiksa, setDiperiksa] = useState(false);
  const [gagal, setGagal] = useState(false);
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
    setGagal(false);
    mulaiSimpan(async () => {
      const token = await buat({ nama, total, infoBayar }).catch(() => null);
      if (token) router.push(`/t/${token}`);
      else setGagal(true);
    });
  }

  return (
    <form ref={form} onSubmit={kirim} noValidate className="flex flex-1 flex-col">
      <div className="grid gap-6">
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
        {gagal && (
          <p className="text-kecil text-error" role="alert">
            Tagihannya belum tersimpan. Cek koneksimu, lalu coba lagi.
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
