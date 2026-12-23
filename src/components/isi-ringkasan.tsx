"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { gerak } from "@/lib/gerak";
import type { CaraPenyelesaian } from "@/lib/hitungan";
import { formatRupiah } from "@/lib/rupiah";
import { perbarui } from "@/lib/simpanan";
import {
  batalkanTanda,
  konfirmasiBayar,
  pilihCara,
  pilihOrang,
  pratinjauCara,
  tandaiSudahGanti,
  type Ringkasan,
  type RingkasanOrang,
  type Simpanan,
  type TagihanSementara,
} from "@/lib/tagihan";
import { AngkaRupiah } from "./angka-rupiah";
import { BilahAksi } from "./bilah-aksi";
import { BlokSelisih } from "./blok-selisih";
import { Ikon } from "./ikon";
import { Kepala } from "./kepala";
import { Panel } from "./panel";
import { TautanTombol, Tombol } from "./tombol";

/** Sama dengan breakpoint `lg`, saat isi pesanan dan ringkasan berdampingan. */
const LAYAR_LEBAR = "(width >= 64rem)";

function tulisCara(
  { cara, selisih, orang }: Ringkasan,
  pembayarId: string,
): string | undefined {
  if (!cara) return undefined;
  const nominal = formatRupiah(selisih.nominal);
  const nama = (id: string) => orang.find((o) => o.id === id)?.nama;
  switch (cara.cara) {
    case "ditanggung-pembayar":
      return `${nominal} ditanggung ${nama(pembayarId)}`;
    case "dibagi-rata":
      return `${nominal} dibagi rata`;
    case "dibebankan":
      return `${nominal} dibebankan ke ${nama(cara.orangId)}`;
  }
}

export function IsiRingkasan({
  tagihan,
  ringkasan,
  simpanan,
}: {
  tagihan: TagihanSementara;
  ringkasan: Ringkasan;
  simpanan: Simpanan;
}) {
  const router = useRouter();
  const [pilih, setPilih] = useState(false);
  const { selisih, orang, cara, semuaLunas } = ringkasan;
  const adaTeman = orang.length > 1;

  function ubahPesanan(orangId: string) {
    perbarui((s) => pilihOrang(s, orangId));
    // Di desktop isi pesanan sudah terlihat di sebelah kiri.
    if (!matchMedia(LAYAR_LEBAR).matches) router.push("/isi");
  }

  return (
    <>
      <Kepala judul="Ringkasan" kembaliKe="/isi" className="lg:hidden" />
      <BlokSelisih
        selisih={selisih}
        totalDibayar={tagihan.totalDibayar}
        penyelesaian={tulisCara(ringkasan, tagihan.pembayarId)}
        semuaLunas={semuaLunas}
      />
      {cara && (
        <button
          type="button"
          className="tekan min-h-sentuh self-start pr-4 font-semibold underline underline-offset-4"
          onClick={() => setPilih(true)}
        >
          Ubah cara bagi selisih
        </button>
      )}

      <AksiUtama
        ringkasan={ringkasan}
        adaTeman={adaTeman}
        onSelesaikan={() => setPilih(true)}
      />

      <ul className="mt-6 border-t border-garis" aria-label="Total per orang">
        {orang.map((o, i) => (
          <BarisOrang
            key={o.id}
            orang={o}
            urutan={i}
            semuaLunas={semuaLunas}
            onUbah={() => ubahPesanan(o.id)}
          />
        ))}
      </ul>
      {adaTeman ? (
        <Link
          href="/teman"
          className="tekan mt-2 flex min-h-sentuh items-center self-start pr-4 font-semibold underline underline-offset-4"
        >
          Ajak teman lagi
        </Link>
      ) : (
        <p className="py-4 text-sekunder">
          Belum ada teman. Ajak mereka isi sendiri, atau tambah namanya di isi
          pesanan.
        </p>
      )}

      <Detail tagihan={tagihan} orang={orang} />

      <Panel
        judul={`${formatRupiah(selisih.nominal)} mau diapain?`}
        buka={pilih && selisih.tanda === "belum-diakui"}
        onTutup={() => setPilih(false)}
      >
        <PilihanCara
          simpanan={simpanan}
          orang={orang}
          onPilih={(baru) => {
            perbarui((s) => pilihCara(s, baru));
            setPilih(false);
          }}
        />
      </Panel>
    </>
  );
}

/** Satu aksi utama, tergantung apa yang masih perlu dibereskan. */
function AksiUtama({
  ringkasan: { selisih, beres, semuaLunas },
  adaTeman,
  onSelesaikan,
}: {
  ringkasan: Ringkasan;
  adaTeman: boolean;
  onSelesaikan: () => void;
}) {
  const posisi = "order-last lg:static lg:order-none lg:mt-0 lg:pb-0";
  if (!adaTeman) {
    return (
      <BilahAksi className={posisi}>
        <TautanTombol href="/teman" className="w-full">
          Ajak teman isi pesanan
        </TautanTombol>
        {!beres && selisih.tanda === "belum-diakui" && (
          <Tombol jenis="teks" className="mt-2 w-full" onClick={onSelesaikan}>
            Selesaikan selisih
          </Tombol>
        )}
      </BilahAksi>
    );
  }
  if (selisih.tanda === "perlu-dicek") {
    return (
      <BilahAksi className={`${posisi} lg:hidden`}>
        <TautanTombol href="/isi" className="w-full">
          Cek pesanan
        </TautanTombol>
      </BilahAksi>
    );
  }
  if (semuaLunas) {
    return (
      <BilahAksi className={posisi}>
        <TautanTombol href="/buat" className="w-full">
          Buat tagihan baru
        </TautanTombol>
      </BilahAksi>
    );
  }
  if (beres) return null;
  return (
    <BilahAksi className={posisi}>
      <Tombol className="w-full" onClick={onSelesaikan}>
        Selesaikan selisih
      </Tombol>
    </BilahAksi>
  );
}

const teksStatus = {
  "belum-bayar": "Belum bayar",
  "menunggu-konfirmasi": "Menunggu konfirmasi",
  lunas: "Lunas",
};

function Status({
  orang,
  urutan,
  semuaLunas,
}: {
  orang: RingkasanOrang;
  urutan: number;
  semuaLunas: boolean;
}) {
  const { status, pembayar, kekurangan, kelebihan } = orang;
  if (pembayar) return <span className="text-sekunder">Yang bayarin</span>;
  if (status === null) {
    return <span className="text-sekunder">Belum isi pesanan</span>;
  }
  if (status === "kurang-bayar") {
    return (
      <span className="font-semibold">
        Kurang bayar {formatRupiah(kekurangan)}
      </span>
    );
  }
  if (status !== "lunas") {
    return <span className="text-sekunder">{teksStatus[status]}</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 font-medium text-lunas">
      <svg
        viewBox="0 0 24 24"
        className="size-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <motion.path
          d="M5 12.5l4.5 4.5L19 7.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{
            ...gerak.centang,
            delay: semuaLunas ? Math.min(urutan * 0.06, 0.3) : 0,
          }}
        />
      </svg>
      Lunas
      {kelebihan > 0 && `, lebih ${formatRupiah(kelebihan)}`}
    </span>
  );
}

function BarisOrang({
  orang,
  urutan,
  semuaLunas,
  onUbah,
}: {
  orang: RingkasanOrang;
  urutan: number;
  semuaLunas: boolean;
  onUbah: () => void;
}) {
  const { id, nama, nominal, tambahan, status, pembayar } = orang;
  return (
    <motion.li layout="position" transition={gerak.masuk} className="border-b border-garis py-3">
      <div className="flex items-start justify-between gap-4">
        <button
          type="button"
          className="tekan flex min-h-sentuh min-w-0 flex-1 items-start text-left"
          onClick={onUbah}
          aria-label={`Ubah pesanan ${nama}`}
        >
          <span className="line-clamp-2 font-semibold wrap-anywhere">
            {nama}
          </span>
        </button>
        <p className="text-right font-semibold tabular-nums">
          <AngkaRupiah nilai={nominal} />
          {tambahan > 0 && (
            <span className="block text-kecil font-normal text-sekunder">
              termasuk selisih {formatRupiah(tambahan)}
            </span>
          )}
        </p>
      </div>
      <div
        className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-kecil ${pembayar ? "" : "min-h-sentuh"}`}
      >
        <div aria-live="polite">
          {/* initial={false}: centang hanya bergerak saat status berubah. */}
          <AnimatePresence initial={false} mode="popLayout">
            <Status
              key={`${status}-${semuaLunas}`}
              orang={orang}
              urutan={urutan}
              semuaLunas={semuaLunas}
            />
          </AnimatePresence>
        </div>
        {(status === "belum-bayar" || status === "kurang-bayar") && (
          <AksiKecil
            label="Sudah ganti"
            untuk={nama}
            onClick={() => perbarui((s) => tandaiSudahGanti(s, id))}
          />
        )}
        {status === "menunggu-konfirmasi" && (
          <div className="flex gap-2">
            <AksiKecil
              polos
              label="Batalkan"
              untuk={nama}
              onClick={() => perbarui((s) => batalkanTanda(s, id))}
            />
            <AksiKecil
              label="Konfirmasi"
              untuk={nama}
              onClick={() => perbarui((s) => konfirmasiBayar(s, id))}
            />
          </div>
        )}
      </div>
    </motion.li>
  );
}

function AksiKecil({
  label,
  untuk,
  polos = false,
  onClick,
}: {
  label: string;
  untuk: string;
  polos?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`tekan min-h-sentuh rounded-tombol px-4 font-semibold ${polos ? "underline underline-offset-4" : "border border-garis-input"}`}
      onClick={onClick}
      aria-label={`${label}, ${untuk}`}
    >
      {label}
    </button>
  );
}

function Detail({
  tagihan,
  orang,
}: {
  tagihan: TagihanSementara;
  orang: RingkasanOrang[];
}) {
  const pemesan = orang.filter(({ pesanan }) => pesanan.length > 0);
  // Di desktop daftar pesanan sudah terlihat di sebelah kiri. Komponen ini hanya
  // dirender di browser, jadi matchMedia aman dipakai untuk nilai awal.
  const [buka, setBuka] = useState(() => !matchMedia(LAYAR_LEBAR).matches);
  return (
    <details
      className="group mt-6 pb-8 text-kecil"
      open={buka}
      onToggle={(e) => setBuka(e.currentTarget.open)}
    >
      <summary className="tekan flex min-h-sentuh cursor-pointer list-none items-center gap-2 self-start text-isi font-semibold [&::-webkit-details-marker]:hidden">
        Detail
        <span className="transition-transform duration-(--durasi-blok) ease-keluar group-open:rotate-180 motion-reduce:transition-none">
          <Ikon nama="bawah" />
        </span>
      </summary>
      <dl className="mt-3 grid gap-2">
        <div className="flex justify-between gap-4">
          <dt className="text-sekunder">Total dibayar</dt>
          <dd className="tabular-nums">{formatRupiah(tagihan.totalDibayar)}</dd>
        </div>
        {tagihan.infoBayar && (
          <div className="flex justify-between gap-4">
            <dt className="shrink-0 text-sekunder">Bayar ke</dt>
            <dd className="text-right wrap-anywhere">{tagihan.infoBayar}</dd>
          </div>
        )}
      </dl>
      {pemesan.length === 0 && (
        <p className="mt-4 text-sekunder">Belum ada pesanan yang diisi.</p>
      )}
      {pemesan.map(({ id, nama, pesanan }) => (
        <motion.div key={id} layout="position" transition={gerak.masuk} className="mt-5">
          <h3 className="font-semibold wrap-anywhere">{nama}</h3>
          <ul>
            <AnimatePresence initial={false} mode="popLayout">
              {pesanan.map((item) => (
                <motion.li
                  key={item.id}
                  layout="position"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: gerak.keluar }}
                  transition={gerak.masuk}
                  className="mt-1 flex justify-between gap-4 text-sekunder"
                >
                  <span className="wrap-anywhere">
                    {item.jumlah} x {item.nama}
                  </span>
                  <span className="tabular-nums">
                    {formatRupiah(item.subtotal)}
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </motion.div>
      ))}
    </details>
  );
}

function PilihanCara({
  simpanan,
  orang,
  onPilih,
}: {
  simpanan: Simpanan;
  orang: RingkasanOrang[];
  onPilih: (cara: CaraPenyelesaian) => void;
}) {
  const pembayar = orang.find((o) => o.pembayar)!;
  const teman = orang.filter((o) => !o.pembayar);
  const jadi = (cara: CaraPenyelesaian, orangId: string) =>
    formatRupiah(pratinjauCara(simpanan, cara).get(orangId) ?? 0);

  return (
    <div className="grid gap-3">
      <TombolCara
        judul={`Ditanggung ${pembayar.nama}`}
        akibat={`${pembayar.nama} jadi ${jadi({ cara: "ditanggung-pembayar" }, pembayar.id)}`}
        onClick={() => onPilih({ cara: "ditanggung-pembayar" })}
      />
      {teman.length > 0 && (
        <>
          <TombolCara
            judul="Bagi rata ke semua"
            akibat={`${teman[0].nama} jadi ${jadi({ cara: "dibagi-rata" }, teman[0].id)}`}
            onClick={() => onPilih({ cara: "dibagi-rata" })}
          />
          <p className="mt-3 text-kecil text-sekunder">
            Atau bebankan ke satu orang
          </p>
          {teman.map(({ id, nama }) => (
            <TombolCara
              key={id}
              judul={nama}
              akibat={`jadi ${jadi({ cara: "dibebankan", orangId: id }, id)}`}
              onClick={() => onPilih({ cara: "dibebankan", orangId: id })}
            />
          ))}
        </>
      )}
    </div>
  );
}

function TombolCara({
  judul,
  akibat,
  onClick,
}: {
  judul: string;
  akibat: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="tekan min-h-tombol rounded-tombol border border-garis-input px-4 py-3 text-left"
      onClick={onClick}
    >
      <span className="block font-semibold wrap-anywhere">{judul}</span>
      <span className="block text-kecil text-sekunder tabular-nums wrap-anywhere">
        {akibat}
      </span>
    </button>
  );
}
