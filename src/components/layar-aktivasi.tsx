"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ambilKelola, salinKelola } from "@/lib/kelola-dari-link";
import { BilahAksi } from "./bilah-aksi";
import { Kepala } from "./kepala";
import { TautanTombol, Tombol } from "./tombol";

type Isi = { pembayar: string; namaTongkrongan: string };
type Keadaan =
  | { jenis: "memuat" }
  | { jenis: "salah" }
  | { jenis: "putus" }
  | { jenis: "siap"; isi: Isi };

// Di memori saja. React bisa menjalankan effect dua kali, sedangkan alamatnya
// sudah dibersihkan sejak pembacaan pertama.
let kelola: string | null = null;

function kirim(jenis: "lihat" | "aktifkan") {
  return fetch("/kelola/data", {
    method: "POST",
    cache: "no-store",
    referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jenis, token: kelola }),
    signal: AbortSignal.timeout(15_000),
  });
}

async function lihat(): Promise<Keadaan> {
  if (!kelola) return { jenis: "salah" };
  try {
    const respons = await kirim("lihat");
    if (respons.ok) return { jenis: "siap", isi: await respons.json() };
    return { jenis: respons.status < 500 ? "salah" : "putus" };
  } catch {
    return { jenis: "putus" };
  }
}

/** Akses baru aktif setelah tombolnya ditekan, bukan saat link dibuka. */
export function LayarAktivasi() {
  const router = useRouter();
  const [keadaan, setKeadaan] = useState<Keadaan>({ jenis: "memuat" });
  const [mengaktifkan, setMengaktifkan] = useState(false);
  const [gagal, setGagal] = useState(false);
  const [salinan, setSalinan] = useState<"berhasil" | "gagal">();

  useEffect(() => {
    let batal = false;
    const baca = () => {
      const baru = ambilKelola(location, history);
      if (baru) kelola = baru;
      void lihat().then((hasil) => {
        if (!batal) setKeadaan(hasil);
      });
    };
    baca();
    const saatGanti = () => {
      if (location.hash) baca();
    };
    window.addEventListener("hashchange", saatGanti);
    return () => {
      batal = true;
      window.removeEventListener("hashchange", saatGanti);
    };
  }, []);

  async function aktifkan() {
    if (mengaktifkan) return;
    setMengaktifkan(true);
    setGagal(false);
    try {
      const respons = await kirim("aktifkan");
      if (respons.ok) {
        const { tongkrongan } = await respons.json();
        kelola = null;
        router.replace(`/g/${tongkrongan}`);
        return;
      }
      if (respons.status < 500) setKeadaan({ jenis: "salah" });
      else setGagal(true);
    } catch {
      setGagal(true);
    }
    setMengaktifkan(false);
  }

  async function salin() {
    if (!kelola) return;
    const berhasil = await salinKelola(
      location.origin,
      kelola,
      navigator.clipboard,
    );
    setSalinan(berhasil ? "berhasil" : "gagal");
  }

  const kelas = "mx-auto flex w-full max-w-[36rem] flex-1 flex-col px-sisi";
  if (keadaan.jenis === "memuat") {
    return (
      <main className={kelas} aria-busy="true">
        <p className="pt-14 text-sekunder" role="status">
          Memeriksa link...
        </p>
      </main>
    );
  }
  if (keadaan.jenis !== "siap") {
    const putus = keadaan.jenis === "putus";
    return (
      <main className={kelas}>
        <Kepala
          judul={putus ? "Belum bisa diperiksa" : "Link kelola tidak berlaku"}
          kembaliKe="/"
        />
        <p className="mb-6 text-sekunder">
          {putus
            ? "Cek koneksimu, lalu coba lagi."
            : "Linknya kurang lengkap atau sudah diganti. Buka lagi link terbaru dari pesan yang kamu simpan."}
        </p>
        {putus ? (
          <Tombol onClick={() => void lihat().then(setKeadaan)}>
            Coba lagi
          </Tombol>
        ) : (
          <TautanTombol href="/">Ke beranda</TautanTombol>
        )}
      </main>
    );
  }
  const { pembayar, namaTongkrongan } = keadaan.isi;
  return (
    <main className={kelas}>
      <Kepala judul={`Kamu ${pembayar}?`} kembaliKe="/" />
      <dl className="grid gap-3 border-y border-garis py-4">
        <div className="flex justify-between gap-4">
          <dt className="text-sekunder">Tongkrongan</dt>
          <dd className="text-right font-semibold wrap-anywhere">
            {namaTongkrongan}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-sekunder">Pembayar</dt>
          <dd className="text-right font-semibold wrap-anywhere">{pembayar}</dd>
        </div>
      </dl>
      <p className="mt-4 text-sekunder">
        Setelah aktif, browser ini bisa mengonfirmasi lunas dan menghapus tagihan
        atas nama {pembayar}. Jangan aktifkan di HP orang lain.
      </p>
      <p className="mt-4 text-sekunder">
        Aksesnya hanya berlaku di browser ini. Kalau halaman ini terbuka di dalam
        WhatsApp, salin linknya, lalu buka di browser yang biasa kamu pakai.
      </p>
      <BilahAksi className="sm:mt-6">
        {gagal && (
          <p className="mb-3 text-kecil text-error" role="alert">
            Belum aktif. Cek koneksimu, lalu coba lagi.
          </p>
        )}
        <Tombol
          className="w-full"
          aria-busy={mengaktifkan}
          onClick={() => void aktifkan()}
        >
          {mengaktifkan ? "Mengaktifkan..." : "Aktifkan di browser ini"}
        </Tombol>
        <Tombol
          jenis="teks"
          className="mt-2 w-full"
          onClick={() => void salin()}
        >
          Salin link
        </Tombol>
        <p className="text-center text-kecil" role="status">
          {salinan === "berhasil" &&
            "Tersalin. Link ini rahasia, jangan tempel di grup."}
          {salinan === "gagal" &&
            "Belum tersalin. Tekan lama linknya di pesanmu, lalu pilih Salin."}
        </p>
      </BilahAksi>
    </main>
  );
}
