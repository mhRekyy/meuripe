"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ingatTongkrongan, tandaiTersimpan } from "@/lib/terakhir";
import type { DataTongkrongan } from "@/lib/tongkrongan";
import { Panel } from "./panel";
import { PanelSimpanKelola } from "./simpan-kelola";
import { tautanTeks, Tombol } from "./tombol";

type Ganti = { jenis: "kelola"; orang: string } | { jenis: "tongkrongan" };

/** Menyimpan link kelola dan mengganti link yang bocor. */
export function KelolaAkses({
  token,
  data,
}: {
  token: string;
  data: DataTongkrongan;
}) {
  const router = useRouter();
  const [simpan, setSimpan] = useState<{ orang: string; baru: boolean }>();
  const [ganti, setGanti] = useState<Ganti>();
  const [mengganti, setMengganti] = useState(false);
  const [gagal, setGagal] = useState(false);
  const saya = data.orang.filter(({ id }) => data.saya.includes(id));
  if (saya.length === 0) return null;
  // Nama hanya perlu ditulis kalau browser ini memegang lebih dari satu link.
  const milik = (nama: string) => (saya.length > 1 ? ` ${nama}` : "");

  function tanya(isi: Ganti) {
    setGagal(false);
    setGanti(isi);
  }

  async function jalankan(isi: Ganti) {
    if (mengganti) return;
    setMengganti(true);
    setGagal(false);
    try {
      const respons = await fetch(`/g/${token}/ganti`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isi),
        signal: AbortSignal.timeout(15_000),
      });
      if (!respons.ok) throw new Error(String(respons.status));
      const { token: baru } = await respons.json();
      setGanti(undefined);
      if (isi.jenis === "kelola") {
        tandaiTersimpan(isi.orang, false);
        setSimpan({ orang: isi.orang, baru: true });
      } else {
        ingatTongkrongan({ token: baru, nama: data.nama });
        router.replace(`/g/${baru}`);
      }
    } catch {
      setGagal(true);
    } finally {
      setMengganti(false);
    }
  }

  return (
    <section
      aria-labelledby="judul-akses"
      className="border-t border-garis pt-4 lg:col-span-2"
    >
      <h2 id="judul-akses" className="font-semibold">
        Akses
      </h2>
      <p className="mt-1 text-kecil text-sekunder">
        Ganti link kalau tersebar ke orang yang salah.
      </p>
      {saya.map(({ id, nama }) => (
        <div key={id} className="flex flex-wrap gap-x-4">
          <button
            type="button"
            className={tautanTeks}
            onClick={() => setSimpan({ orang: id, baru: false })}
          >
            Simpan link kelola{milik(nama)}
          </button>
          <button
            type="button"
            className={tautanTeks}
            onClick={() => tanya({ jenis: "kelola", orang: id })}
          >
            Ganti link kelola{milik(nama)}
          </button>
        </div>
      ))}
      <button
        type="button"
        className={tautanTeks}
        onClick={() => tanya({ jenis: "tongkrongan" })}
      >
        Ganti link tongkrongan
      </button>

      {saya.map(({ id }) => (
        <PanelSimpanKelola
          key={id}
          orangId={id}
          buka={simpan?.orang === id}
          baruDiganti={simpan?.baru}
          onTutup={() => setSimpan(undefined)}
        />
      ))}
      <Panel
        judul={
          ganti?.jenis === "kelola"
            ? "Ganti link kelola?"
            : "Ganti link tongkrongan?"
        }
        buka={ganti !== undefined}
        onTutup={() => setGanti(undefined)}
      >
        <ul className="mb-6 grid list-disc gap-2 pl-5">
          {ganti?.jenis === "kelola" ? (
            <>
              <li>Link kelola yang lama langsung mati di semua HP dan browser lain.</li>
              <li>Browser ini tetap bisa mengelola tagihanmu.</li>
              <li>Simpan link yang baru setelah ini, karena yang lama tidak bisa dipakai lagi.</li>
            </>
          ) : (
            <>
              <li>Link tongkrongan yang lama langsung mati untuk semua orang.</li>
              <li>Semua link teman di tongkrongan ini ikut mati, termasuk yang sudah terkirim di WhatsApp.</li>
              <li>Teman perlu link baru darimu, lalu memilih namanya lagi.</li>
              <li>Pesanan, status bayar, dan link kelola tidak berubah.</li>
            </>
          )}
        </ul>
        {gagal && (
          <p className="mb-3 text-kecil text-error" role="alert">
            Linknya belum diganti. Cek koneksimu, lalu coba lagi.
          </p>
        )}
        <Tombol
          className="w-full"
          aria-busy={mengganti}
          onClick={() => ganti && void jalankan(ganti)}
        >
          {mengganti ? "Mengganti..." : "Ganti link"}
        </Tombol>
      </Panel>
    </section>
  );
}
