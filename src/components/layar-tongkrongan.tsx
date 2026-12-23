"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { useAsal } from "@/lib/asal";
import { gerak } from "@/lib/gerak";
import type { UtangTagihan } from "@/lib/hitungan";
import { useTongkrongan } from "@/lib/pakai-tongkrongan";
import { formatRupiah } from "@/lib/rupiah";
import { formatTanggal } from "@/lib/tanggal";
import type {
  DataTongkrongan,
  PerintahSaldo,
  PotretTongkrongan,
  SaldoTampil,
} from "@/lib/tongkrongan";
import { linkWhatsApp, pesanTongkrongan } from "@/lib/whatsapp";
import { AksiKecil } from "./aksi-kecil";
import { AngkaRupiah } from "./angka-rupiah";
import { BilahAksi } from "./bilah-aksi";
import { BilahGalat } from "./bilah-galat";
import { Ikon } from "./ikon";
import { Kepala } from "./kepala";
import { TautanTombol, TombolLuar } from "./tombol";

/** Semua tagihan satu tongkrongan, dan siapa berutang ke siapa. */
export function LayarTongkrongan({
  token,
  awal,
}: {
  token: string;
  awal: PotretTongkrongan;
}) {
  const { data, galat, sibuk, kirim, tutupGalat } = useTongkrongan(token, awal);
  const link = `${useAsal()}/g/${token}`;
  return (
    <>
      <BilahGalat galat={galat} onTutup={tutupGalat} />
      <main className="mx-auto flex w-full max-w-[36rem] flex-1 flex-col px-sisi lg:max-w-[60rem]">
        <Kepala judul={data.nama} kembaliKe="/" />
        <div className="grid gap-10 pb-8 lg:grid-cols-2 lg:gap-16">
          <DaftarSaldo data={data} sibuk={sibuk} onKirim={kirim} />
          <DaftarTagihan data={data} />
        </div>
        <BilahAksi className="lg:grid lg:grid-cols-2 lg:gap-16">
          <TautanTombol href={`/g/${token}/buat`} className="w-full">
            Buat tagihan
          </TautanTombol>
          <TombolLuar
            jenis="teks"
            href={linkWhatsApp(pesanTongkrongan(link))}
            className="mt-2 w-full lg:mt-0"
          >
            Bagikan link tongkrongan
          </TombolLuar>
        </BilahAksi>
      </main>
    </>
  );
}

const judulBagian = "font-judul text-xl font-bold";

function namaDari(data: DataTongkrongan) {
  const nama = new Map(data.orang.map((o) => [o.id, o.nama]));
  return (id: string) => nama.get(id) ?? "";
}

function DaftarSaldo({
  data,
  sibuk,
  onKirim,
}: {
  data: DataTongkrongan;
  sibuk: boolean;
  onKirim: (perintah: PerintahSaldo) => void;
}) {
  const nama = namaDari(data);
  return (
    <section aria-labelledby="judul-saldo" aria-busy={sibuk}>
      <h2 id="judul-saldo" className={judulBagian}>
        Saldo
      </h2>
      {data.saldo.length === 0 ? (
        <p className="mt-3 border-t border-garis pt-4 text-sekunder">
          Tidak ada utang di tongkrongan ini.
        </p>
      ) : (
        <ul className="mt-3 border-t border-garis">
          <AnimatePresence initial={false} mode="popLayout">
            {data.saldo.map((s) => (
              <motion.li
                key={[s.dari, s.ke].sort().join()}
                layout="position"
                exit={{ opacity: 0, transition: gerak.keluar }}
                transition={gerak.masuk}
                className="border-b border-garis py-4"
              >
                <BarisSaldo saldo={s} data={data} nama={nama} onKirim={onKirim} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      {data.lunas.length > 0 && (
        <>
          <h3 className="mt-8 font-semibold">Sudah dilunasi</h3>
          <ul className="mt-2 border-t border-garis">
            {data.lunas.map((p) => (
              <li key={p.id} className="border-b border-garis py-3">
                <div className="flex items-start justify-between gap-4">
                  <p className="min-w-0 wrap-anywhere">
                    {nama(p.dari)} ke {nama(p.ke)}
                  </p>
                  <p className="tabular-nums">{formatRupiah(p.nominal)}</p>
                </div>
                <p className="text-kecil text-lunas">
                  Lunas, {formatTanggal(p.dikonfirmasi!)}
                </p>
                <Rincian saldo={p} data={data} nama={nama} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function BarisSaldo({
  saldo: s,
  data,
  nama,
  onKirim,
}: {
  saldo: SaldoTampil;
  data: DataTongkrongan;
  nama: (id: string) => string;
  onKirim: (perintah: PerintahSaldo) => void;
}) {
  const [dari, ke] = [nama(s.dari), nama(s.ke)];
  const tandai = () =>
    onKirim({ jenis: "tandai", dari: s.dari, ke: s.ke, nominal: s.nominal });

  let status: ReactNode = "Belum diganti";
  let aksi: ReactNode = (
    <AksiKecil label="Sudah ganti" untuk={dari} onClick={tandai} />
  );
  if (s.nominal === 0) {
    status = "Impas, tidak ada yang perlu diganti";
    aksi = null;
  } else if (s.terhalang) {
    status = "Ada pembayaran tagihan yang menunggu konfirmasi";
    aksi = null;
  } else if (s.menungguId) {
    const id = s.menungguId;
    status = `Menunggu konfirmasi ${ke}`;
    aksi = (
      <div className="flex gap-2">
        <AksiKecil
          polos
          label="Batalkan"
          untuk={dari}
          onClick={() => onKirim({ jenis: "batalkan", id })}
        />
        {s.sayaPenerima && (
          <AksiKecil
            label="Konfirmasi"
            untuk={dari}
            onClick={() =>
              onKirim({ jenis: "konfirmasi", id, nominal: s.nominal })
            }
          />
        )}
      </div>
    );
  } else if (s.tandaBasi) {
    status = "Saldonya berubah setelah ditandai, tandai lagi";
  }

  return (
    <>
      <p className="wrap-anywhere">
        <span className="font-semibold">{dari}</span>
        {s.nominal === 0 ? " dan " : " berutang ke "}
        <span className="font-semibold">{ke}</span>
      </p>
      <p className="font-judul text-judul font-bold tabular-nums">
        <AngkaRupiah nilai={s.nominal} />
      </p>
      <div className="flex min-h-sentuh flex-wrap items-center justify-between gap-x-4 gap-y-1 text-kecil">
        <p className="text-sekunder" aria-live="polite">
          {status}
        </p>
        {aksi}
      </div>
      {s.menungguId && !s.sayaPenerima && (
        <p className="text-kecil text-sekunder">
          {ke} bisa mengonfirmasi dari browser yang menyimpan link kelolanya.
        </p>
      )}
      <Rincian saldo={s} data={data} nama={nama} />
    </>
  );
}

/** Utang asal dari kedua arah. Yang mengurangi ditulis dengan tanda minus. */
function Rincian({
  saldo,
  data,
  nama,
}: {
  saldo: { dari: string; rincian: UtangTagihan[] };
  data: DataTongkrongan;
  nama: (id: string) => string;
}) {
  return (
    <details className="group text-kecil">
      <summary className="tekan flex min-h-sentuh w-fit cursor-pointer list-none items-center gap-1 pr-4 font-semibold [&::-webkit-details-marker]:hidden">
        Rincian
        <span className="transition-transform duration-(--durasi-blok) ease-keluar group-open:rotate-180 motion-reduce:transition-none">
          <Ikon nama="bawah" />
        </span>
      </summary>
      <ul className="pb-2">
        {saldo.rincian.map((u) => {
          const tagihan = data.tagihan.find((t) => t.id === u.tagihanId);
          if (!tagihan) return null;
          return (
            <li key={`${u.tagihanId} ${u.dari}`}>
              <Link
                href={`/t/${tagihan.token}`}
                prefetch={false}
                className="tekan flex min-h-sentuh items-center justify-between gap-4 py-1"
              >
                <span className="min-w-0 wrap-anywhere">
                  <span className="underline underline-offset-4">
                    {formatTanggal(tagihan.dibuat)}
                  </span>
                  <span className="block text-sekunder">
                    {nama(u.dari)} berutang ke {nama(u.ke)}
                  </span>
                </span>
                <span className="shrink-0 tabular-nums">
                  {u.dari === saldo.dari ? "" : "-"}
                  {formatRupiah(u.nominal)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

const teksStatus = {
  selisih: "Selisih belum beres",
  "belum-lunas": "Belum lunas",
  lunas: "Lunas",
};

function DaftarTagihan({ data }: { data: DataTongkrongan }) {
  const nama = namaDari(data);
  return (
    <section aria-labelledby="judul-tagihan">
      <h2 id="judul-tagihan" className={judulBagian}>
        Tagihan
      </h2>
      {data.tagihan.length === 0 ? (
        <p className="mt-3 border-t border-garis pt-4 text-sekunder">
          Belum ada tagihan.
        </p>
      ) : (
        <ul className="mt-3 border-t border-garis">
          {data.tagihan.map((t) => (
            <li key={t.id} className="border-b border-garis">
              <Link
                href={`/t/${t.token}`}
                prefetch={false}
                className="tekan block py-3"
              >
                <span className="flex items-start justify-between gap-4">
                  <span className="min-w-0 font-semibold wrap-anywhere">
                    {nama(t.pembayarId)} bayarin
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {formatRupiah(t.totalDibayar)}
                  </span>
                </span>
                <span className="mt-1 flex flex-wrap justify-between gap-x-4 text-kecil text-sekunder">
                  <span>{formatTanggal(t.dibuat)}</span>
                  <span className={t.status === "lunas" ? "text-lunas" : ""}>
                    {teksStatus[t.status]}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
