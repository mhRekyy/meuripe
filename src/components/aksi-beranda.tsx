"use client";

import { useEffect, useState } from "react";
import { periksaTongkrongan, useTongkronganTerakhir } from "@/lib/terakhir";
import { BilahAksi } from "./bilah-aksi";
import { TautanLanjut } from "./tautan-lanjut";
import { TautanTombol } from "./tombol";

/** Tongkrongan terakhir di browser ini jadi pilihan utama. */
export function AksiBeranda() {
  const terakhir = useTongkronganTerakhir();
  const [diganti, setDiganti] = useState<string>();
  const { token, nama } = terakhir ?? {};

  useEffect(() => {
    if (!token) return;
    // Tidak dibatalkan saat token berubah: menghapus link lama dari ingatan
    // justru mengubah token, padahal penjelasannya masih harus tampil.
    void periksaTongkrongan(token).then((berlaku) => {
      if (!berlaku) setDiganti(nama);
    });
  }, [token, nama]);

  return (
    <BilahAksi className="sm:mt-0 sm:w-80">
      {terakhir ? (
        <>
          <p className="mb-3 font-semibold wrap-anywhere">{terakhir.nama}</p>
          <TautanTombol
            href={`/g/${terakhir.token}/buat`}
            prefetch={false}
            className="w-full"
          >
            Buat tagihan di sini
          </TautanTombol>
          <div className="mt-2 flex justify-between">
            <TautanTombol
              href={`/g/${terakhir.token}`}
              prefetch={false}
              jenis="teks"
              className="px-1! whitespace-nowrap"
            >
              Lihat saldo
            </TautanTombol>
            <TautanTombol href="/buat" jenis="teks" className="px-1! whitespace-nowrap">
              Tongkrongan baru
            </TautanTombol>
          </div>
        </>
      ) : (
        <>
          {diganti !== undefined && (
            <p className="mb-4 text-kecil wrap-anywhere" role="status">
              Link {diganti} sudah diganti, jadi tidak bisa dibuka lagi dari sini.
              Minta link baru ke teman yang pernah bayarin.
            </p>
          )}
          <TautanTombol href="/buat" className="w-full">
            {diganti === undefined ? "Buat tagihan" : "Tongkrongan baru"}
          </TautanTombol>
          {diganti === undefined && <TautanLanjut />}
        </>
      )}
    </BilahAksi>
  );
}
