"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { sambungkan } from "./langsung";
import type { PerintahSaldo, PotretTongkrongan } from "./tongkrongan";

const pesanGalat: Record<string, string> = {
  berubah: "Saldonya baru saja berubah. Cek nominalnya, lalu coba lagi.",
  terhalang:
    "Masih ada pembayaran tagihan yang menunggu konfirmasi. Bereskan itu dulu.",
  "tidak-boleh":
    "Aksi ini butuh link kelola orangnya. Aktifkan dulu di browser ini.",
};
const pesanGagal = "Belum tersimpan. Cek koneksimu, lalu coba lagi.";

async function minta(token: string, isi?: PerintahSaldo): Promise<Response> {
  return fetch(`/g/${token}/data`, {
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
    ...(isi && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isi),
    }),
  });
}

export function useTongkrongan(token: string, awal: PotretTongkrongan) {
  const [potret, setPotret] = useState(awal);
  const [galat, setGalat] = useState<string>();
  const [sibuk, setSibuk] = useState(false);
  const [hilang, setHilang] = useState(false);
  const versi = useRef(awal.versi);
  const mengirim = useRef(false);

  const terima = useCallback((baru: PotretTongkrongan) => {
    // Jawaban yang datang terlambat tidak menimpa yang lebih baru.
    if (baru.versi < versi.current) return;
    versi.current = baru.versi;
    setPotret(baru);
  }, []);

  const muat = useCallback(async () => {
    try {
      const respons = await minta(token);
      if (respons.ok) terima(await respons.json());
      // Linknya baru saja diganti dari layar lain.
      else if (respons.status === 404) setHilang(true);
    } catch {
      // Dicoba lagi di pengecekan berikutnya.
    }
  }, [token, terima]);

  useEffect(
    () =>
      sambungkan(awal.kanal, {
        muat: () => void muat(),
        sinyal: (baru) => {
          if (baru > versi.current) void muat();
        },
      }),
    [awal.kanal, muat],
  );

  async function kirim(perintah: PerintahSaldo) {
    if (mengirim.current) return;
    mengirim.current = true;
    setSibuk(true);
    setGalat(undefined);
    try {
      const respons = await minta(token, perintah);
      const jawaban = await respons.json();
      if (respons.ok) {
        terima(jawaban);
      } else {
        setGalat(pesanGalat[jawaban.kode] ?? pesanGagal);
        await muat();
      }
    } catch {
      setGalat(pesanGagal);
      await muat();
    } finally {
      mengirim.current = false;
      setSibuk(false);
    }
  }

  return {
    data: potret.data,
    hilang,
    galat,
    sibuk,
    kirim,
    tutupGalat: () => setGalat(undefined),
  };
}
