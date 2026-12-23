"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { sambungkan } from "./langsung";
import type { Perintah, Potret } from "./tagihan";
import { ingatTerakhir } from "./terakhir";
import { buatToko, type Jawaban, type Toko } from "./toko-tagihan";

async function minta(token: string, isi?: Perintah): Promise<Jawaban> {
  const respons = await fetch(`/t/${token}/data`, {
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
    ...(isi && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isi),
      // Tap terakhir tetap terkirim walau halaman langsung ditutup.
      keepalive: true,
    }),
  });
  const jawaban = await respons.json();
  if (respons.ok) {
    return jawaban.terhapus
      ? { hasil: "tidak-ada" }
      : { hasil: "ada", potret: jawaban as Potret };
  }
  // 404 saat mengubah bisa berarti satu item saja; muat ulang yang menentukan.
  if (respons.status === 404 && !isi) return { hasil: "tidak-ada" };
  return { hasil: "galat", kode: String(jawaban.kode) };
}

type Entri = { toko: Toko; pakai: (kanal: string) => () => void };

/** Sambungan langsung dibuka selama ada layar yang memakai tagihan ini. */
function buatEntri(token: string, awal: Potret): Entri {
  const toko = buatToko(awal, {
    baca: () => minta(token),
    kirim: (perintah) => minta(token, perintah),
  });
  let pemakai = 0;
  let putuskan: (() => void) | undefined;
  return {
    toko,
    pakai(kanal) {
      pemakai++;
      putuskan ??= sambungkan(kanal, toko);
      return () => {
        pemakai--;
        // Diberi jeda supaya sambungan tidak putus saat berpindah layar.
        setTimeout(() => {
          if (pemakai > 0) return;
          putuskan?.();
          putuskan = undefined;
        }, 1_000);
      };
    },
  };
}

// Satu toko per tagihan, tetap hidup saat berpindah antar layar.
const semua = new Map<string, Entri>();

function ambilEntri(token: string, awal: Potret): Entri {
  const ada = semua.get(token);
  if (ada) return ada;
  const entri = buatEntri(token, awal);
  // Di server setiap permintaan harus terpisah, jadi tidak disimpan.
  if (typeof window !== "undefined") semua.set(token, entri);
  return entri;
}

export function useTagihan(token: string, awal: Potret) {
  const [entri] = useState(() => ambilEntri(token, awal));
  const [keadaanAwal] = useState(() => ({ potret: awal }));
  const { toko } = entri;
  const keadaan = useSyncExternalStore(
    toko.dengarkan,
    toko.ambil,
    () => keadaanAwal,
  );

  useEffect(() => toko.terimaAwal(awal), [toko, awal]);

  useEffect(() => entri.pakai(awal.kanal), [entri, awal.kanal]);

  const ada = keadaan.potret !== null;
  useEffect(() => ingatTerakhir(ada ? token : null), [token, ada]);

  return { keadaan, toko };
}

type IsiKonteks = { token: string; toko: Toko };

export const KonteksTagihan = createContext<IsiKonteks | null>(null);

export function useToko(): IsiKonteks {
  const konteks = useContext(KonteksTagihan);
  if (!konteks) throw new Error("useToko dipakai di luar tagihan");
  return konteks;
}
