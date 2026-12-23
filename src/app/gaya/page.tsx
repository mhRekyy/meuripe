import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { BlokSelisih } from "@/components/blok-selisih";
import { Ikon } from "@/components/ikon";
import { Tombol } from "@/components/tombol";
import { CobaInput, CobaSelisih } from "./coba";

export const metadata: Metadata = {
  title: "Gaya | Meuripé",
  robots: { index: false },
};

const warna = [
  { nama: "Latar", kode: "#FAFAF8", kelas: "bg-latar" },
  { nama: "Teks dan tombol", kode: "#1F1A17", kelas: "bg-teks" },
  { nama: "Teks sekunder", kode: "#6B645E", kelas: "bg-sekunder" },
  { nama: "Lunas", kode: "#1E7A4B", kelas: "bg-lunas" },
  { nama: "Error", kode: "#B93A2B", kelas: "bg-error" },
  { nama: "Belum beres", kode: "#FFC83D", kelas: "bg-belum-beres" },
];

function Bagian({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section className="mt-bagian border-t border-garis pt-6">
      <h2 className="mb-6 text-kecil font-medium text-sekunder">{judul}</h2>
      {children}
    </section>
  );
}

export default function Gaya() {
  // Hanya contoh untuk pengembangan, tidak ikut dipasang online.
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto w-full max-w-[60rem] px-sisi py-bagian">
      <h1 className="font-judul text-nominal font-bold tracking-tight">
        Meuripé
      </h1>
      <p className="mt-3 text-sekunder">Bayarin dulu, beres belakangan.</p>

      <Bagian judul="Blok selisih">
        <div className="grid gap-5 md:grid-cols-2 md:gap-10">
          <BlokSelisih
            selisih={{ nominal: 9_000, tanda: "belum-diakui" }}
            totalDibayar={87_000}
          />
          <BlokSelisih
            selisih={{ nominal: 0, tanda: "cocok" }}
            totalDibayar={87_000}
          />
        </div>
      </Bagian>

      <Bagian judul="Baris menu, coba tambah sampai pas">
        <CobaSelisih />
      </Bagian>

      <Bagian judul="Font">
        <p className="font-judul text-judul font-bold">Budi pesan apa?</p>
        <p className="mt-1 text-kecil text-sekunder">
          Bricolage Grotesque: nama produk, judul, nominal besar
        </p>
        <p className="mt-6">
          Teman mengisi pesanannya sendiri, kapan pun sempat.
        </p>
        <p className="mt-1 text-kecil text-sekunder">
          Plus Jakarta Sans: teks, tombol, formulir, nominal di daftar
        </p>
      </Bagian>

      <Bagian judul="Warna">
        <ul className="grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-3">
          {warna.map(({ nama, kode, kelas }) => (
            <li key={kode}>
              <div
                className={`h-16 rounded-tombol border border-garis ${kelas}`}
              />
              <p className="mt-2 text-kecil font-medium">{nama}</p>
              <p className="text-kecil text-sekunder">{kode}</p>
            </li>
          ))}
        </ul>
        <p className="mt-6 flex items-center gap-2 font-medium text-lunas">
          <Ikon nama="centang" />
          Lunas
        </p>
      </Bagian>

      <Bagian judul="Tombol">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Tombol>Buat tagihan</Tombol>
          <Tombol jenis="garis">Kirim ke WhatsApp</Tombol>
          <Tombol jenis="teks">Tambah item</Tombol>
        </div>
      </Bagian>

      <Bagian judul="Input">
        <CobaInput />
      </Bagian>
    </main>
  );
}
