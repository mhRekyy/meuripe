"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { BilahAksi } from "@/components/bilah-aksi";
import { KolomInput, KolomRupiah } from "@/components/kolom-input";
import { Tombol } from "@/components/tombol";
import { perbarui, useSimpanan } from "@/lib/simpanan";
import { buatTagihan } from "@/lib/tagihan";

export function FormTagihan() {
  const router = useRouter();
  const adaTagihan = Boolean(useSimpanan()?.tagihan);
  const form = useRef<HTMLFormElement>(null);
  const [nama, setNama] = useState("");
  const [total, setTotal] = useState<number | null>(null);
  const [infoBayar, setInfoBayar] = useState("");
  const [diperiksa, setDiperiksa] = useState(false);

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
    perbarui((s) => buatTagihan(s, { nama, total, infoBayar }));
    router.push("/isi");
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
        {adaTagihan && (
          <p className="text-kecil text-sekunder">
            Tagihan sebelumnya akan diganti dengan yang ini.
          </p>
        )}
      </div>
      <BilahAksi className="sm:mt-6">
        <Tombol type="submit" className="w-full">
          Isi pesanan
        </Tombol>
      </BilahAksi>
    </form>
  );
}
