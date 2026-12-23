"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, useSyncExternalStore } from "react";
import { useAsal } from "@/lib/asal";
import { gerak } from "@/lib/gerak";
import type { CaraPenyelesaian } from "@/lib/hitungan";
import { formatRupiah } from "@/lib/rupiah";
import { useToko } from "@/lib/pakai-tagihan";
import {
  pratinjauCara,
  type DataTagihan,
  type Ringkasan,
  type RingkasanOrang,
} from "@/lib/tagihan";
import type { Pengingat } from "@/lib/tongkrongan";
import { pesanAjakan, pesanPengingat } from "@/lib/whatsapp";
import { AksiKecil } from "./aksi-kecil";
import { AngkaRupiah } from "./angka-rupiah";
import { BilahAksi } from "./bilah-aksi";
import { BlokSelisih } from "./blok-selisih";
import { Ikon } from "./ikon";
import { Kepala } from "./kepala";
import { Panel } from "./panel";
import { PanelPesan } from "./panel-pesan";
import { IngatkanSimpan, PanelSimpanKelola } from "./simpan-kelola";
import { pindahLayar } from "./tautan-layar";
import { tautanTeks, Tombol, TombolLayar, TombolLuar } from "./tombol";

/** Sama dengan breakpoint `lg`, saat isi pesanan dan ringkasan berdampingan. */
const LAYAR_LEBAR = "(width >= 64rem)";

function useLayarLebar(): boolean {
  return useSyncExternalStore(
    (beriTahu) => {
      const media = matchMedia(LAYAR_LEBAR);
      media.addEventListener("change", beriTahu);
      return () => media.removeEventListener("change", beriTahu);
    },
    () => matchMedia(LAYAR_LEBAR).matches,
    () => true,
  );
}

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
}: {
  tagihan: DataTagihan;
  ringkasan: Ringkasan;
}) {
  const { token, toko } = useToko();
  const [pilih, setPilih] = useState(false);
  const pembayar = ringkasan.orang.find((o) => o.pembayar)!;
  const asal = useAsal();
  const [ajak, setAjak] = useState(false);
  const bukaAjakan = () => setAjak(true);
  const { selisih, orang, cara, semuaLunas } = ringkasan;
  const adaTeman = orang.length > 1;

  function ubahPesanan(orangId: string) {
    toko.pilihOrang(orangId);
    // Di desktop isi pesanan sudah terlihat di sebelah kiri.
    if (!matchMedia(LAYAR_LEBAR).matches) pindahLayar(`/t/${token}`);
  }

  return (
    <>
      <Kepala
        judul="Ringkasan"
        kembaliKe={`/t/${token}`}
        satuTagihan
        className="lg:hidden"
      />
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

      <IngatkanSimpan orangId={tagihan.pembayarId} />

      <AksiUtama
        ringkasan={ringkasan}
        adaTeman={adaTeman}
        onAjak={bukaAjakan}
        onSelesaikan={() => setPilih(true)}
      />

      <ul className="mt-6 border-t border-garis" aria-label="Total per orang">
        {orang.map((o, i) => (
          <BarisOrang
            key={o.id}
            orang={o}
            urutan={i}
            semuaLunas={semuaLunas}
            ditandai={tagihan.orang[i].ditandai}
            onUbah={() => ubahPesanan(o.id)}
          />
        ))}
      </ul>
      {adaTeman ? (
        <button
          type="button"
          className={`${tautanTeks} mt-2`}
          onClick={bukaAjakan}
        >
          Ajak teman lagi
        </button>
      ) : (
        <p className="py-4 text-sekunder">
          Belum ada teman. Ajak mereka isi sendiri, atau tambah namanya di isi
          pesanan.
        </p>
      )}

      {orang.some(({ kekurangan }) => kekurangan > 0) && (
        <Ingatkan token={token} asal={asal} />
      )}
      {/* Tautan biasa: alamat tongkrongan baru diketahui lewat server. */}
      <a href={`/t/${token}/tongkrongan`} className={tautanTeks}>
        Lihat saldo tongkrongan
      </a>

      <Detail tagihan={tagihan} orang={orang} />
      <PanelPesan
        judul="Ajak teman isi pesanan"
        pesan={pesanAjakan({
          asal,
          token,
          pembayar: pembayar.nama,
          total: tagihan.totalDibayar,
        })}
        buka={ajak}
        onTutup={() => setAjak(false)}
      />
      <KelolaTagihan
        pembayarId={tagihan.pembayarId}
        sudahDilunasi={orang.some(({ lewatSaldo }) => lewatSaldo > 0)}
      />

      <Panel
        judul={`${formatRupiah(selisih.nominal)} mau diapain?`}
        buka={pilih && selisih.tanda === "belum-diakui"}
        onTutup={() => setPilih(false)}
      >
        <PilihanCara
          tagihan={tagihan}
          orang={orang}
          onPilih={(baru) => {
            toko.kirim({ jenis: "pilih-cara", cara: baru });
            setPilih(false);
          }}
        />
      </Panel>
    </>
  );
}

/** Isinya diambil saat dibuka, karena saldo bersih melihat semua tagihan. */
function Ingatkan({ token, asal }: { token: string; asal: string }) {
  const [buka, setBuka] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);
  const [kosong, setKosong] = useState<string>();

  async function siapkan() {
    setPesan(null);
    setKosong(undefined);
    setBuka(true);
    try {
      const respons = await fetch(`/t/${token}/pengingat`, {
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      });
      if (!respons.ok) throw new Error(String(respons.status));
      const { pengingat }: { pengingat: Pengingat | null } =
        await respons.json();
      if (pengingat) setPesan(pesanPengingat({ asal, ...pengingat }));
      else {
        setKosong(
          "Tidak ada yang perlu diingatkan. Utangnya impas dengan tagihan lain atau sedang menunggu konfirmasi.",
        );
      }
    } catch {
      setKosong("Pesannya belum bisa disiapkan. Cek koneksimu, lalu coba lagi.");
    }
  }

  return (
    <>
      <button type="button" className={tautanTeks} onClick={() => void siapkan()}>
        Ingatkan yang belum lunas
      </button>
      <PanelPesan
        judul="Ingatkan yang belum lunas"
        pesan={pesan}
        kosong={kosong}
        buka={buka}
        onTutup={() => setBuka(false)}
      />
    </>
  );
}

/** Satu aksi utama, tergantung apa yang masih perlu dibereskan. */
function AksiUtama({
  ringkasan: { selisih, beres, semuaLunas },
  adaTeman,
  onAjak,
  onSelesaikan,
}: {
  ringkasan: Ringkasan;
  adaTeman: boolean;
  onAjak: () => void;
  onSelesaikan: () => void;
}) {
  const { token } = useToko();
  const posisi = "order-last lg:static lg:order-none lg:mt-0 lg:pb-0";
  if (!adaTeman) {
    return (
      <BilahAksi className={posisi}>
        <Tombol className="w-full" onClick={onAjak}>
          Ajak teman isi pesanan
        </Tombol>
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
        <TombolLayar href={`/t/${token}`} className="w-full">
          Cek pesanan
        </TombolLayar>
      </BilahAksi>
    );
  }
  if (semuaLunas) {
    return (
      <BilahAksi className={posisi}>
        <TombolLuar
          target="_self"
          href={`/t/${token}/tongkrongan?ke=buat`}
          className="w-full"
        >
          Buat tagihan baru
        </TombolLuar>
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
      {orang.lewatSaldo > 0 ? "Lunas lewat saldo" : "Lunas"}
      {kelebihan > 0 && `, lebih ${formatRupiah(kelebihan)}`}
    </span>
  );
}

function BarisOrang({
  orang,
  urutan,
  semuaLunas,
  ditandai,
  onUbah,
}: {
  orang: RingkasanOrang;
  urutan: number;
  semuaLunas: boolean;
  /** Nominal yang ditandai sudah diganti, itu yang dikonfirmasi. */
  ditandai: number;
  onUbah: () => void;
}) {
  const { id, nama, nominal, tambahan, status, pembayar } = orang;
  const { toko } = useToko();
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
            onClick={() =>
              toko.kirim({
                jenis: "tandai",
                orangId: id,
                nominal: orang.kekurangan,
              })
            }
          />
        )}
        {status === "menunggu-konfirmasi" && (
          <div className="flex gap-2">
            <AksiKecil
              polos
              label="Batalkan"
              untuk={nama}
              onClick={() => toko.kirim({ jenis: "batalkan", orangId: id })}
            />
            <AksiKecil
              label="Konfirmasi"
              untuk={nama}
              onClick={() =>
                toko.kirim({
                  jenis: "konfirmasi",
                  orangId: id,
                  nominal: ditandai,
                })
              }
            />
          </div>
        )}
      </div>
    </motion.li>
  );
}

function Detail({
  tagihan,
  orang,
}: {
  tagihan: DataTagihan;
  orang: RingkasanOrang[];
}) {
  const pemesan = orang.filter(({ pesanan }) => pesanan.length > 0);
  // Di desktop daftar pesanan sudah terlihat di sebelah kiri, jadi tertutup dulu.
  const lebar = useLayarLebar();
  const [pilihan, setPilihan] = useState<boolean>();
  const buka = pilihan ?? !lebar;
  return (
    <details
      className="group mt-6 pb-4 text-kecil"
      open={buka}
      onToggle={(e) => {
        if (e.currentTarget.open !== buka) setPilihan(e.currentTarget.open);
      }}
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

/** Hal yang jarang dipakai: menyimpan akses kelola dan menghapus tagihan. */
function KelolaTagihan({
  pembayarId,
  sudahDilunasi,
}: {
  pembayarId: string;
  sudahDilunasi: boolean;
}) {
  const { toko } = useToko();
  const [simpan, setSimpan] = useState(false);
  const [hapus, setHapus] = useState(false);
  return (
    <section
      aria-label="Kelola tagihan"
      className="mt-2 border-t border-garis pt-4 pb-8"
    >
      <p className="text-kecil text-sekunder">
        Akses mengelola tagihanmu tersimpan di browser ini. Simpan link kelolanya
        supaya tidak hilang atau untuk pindah HP.
      </p>
      <button
        type="button"
        className={tautanTeks}
        onClick={() => setSimpan(true)}
      >
        Simpan link kelola
      </button>
      <PanelSimpanKelola
        orangId={pembayarId}
        buka={simpan}
        onTutup={() => setSimpan(false)}
      />
      {sudahDilunasi ? (
        <p className="mt-2 text-kecil text-sekunder">
          Tagihan ini tidak bisa dihapus karena sudah masuk pelunasan saldo.
        </p>
      ) : (
        <button
          type="button"
          className={`${tautanTeks} text-error`}
          onClick={() => setHapus(true)}
        >
          Hapus tagihan
        </button>
      )}
      <Panel
        judul="Hapus tagihan ini?"
        buka={hapus}
        onTutup={() => setHapus(false)}
      >
        <p className="mb-6 text-sekunder">
          Semua pesanan dan status bayarnya ikut hilang untuk semua orang, dan
          tidak bisa dikembalikan.
        </p>
        <Tombol
          className="w-full"
          onClick={() => {
            setHapus(false);
            toko.kirim({ jenis: "hapus" });
          }}
        >
          Hapus tagihan
        </Tombol>
      </Panel>
    </section>
  );
}

function PilihanCara({
  tagihan,
  orang,
  onPilih,
}: {
  tagihan: DataTagihan;
  orang: RingkasanOrang[];
  onPilih: (cara: CaraPenyelesaian) => void;
}) {
  const pembayar = orang.find((o) => o.pembayar)!;
  const teman = orang.filter((o) => !o.pembayar);
  const jadi = (cara: CaraPenyelesaian, orangId: string) =>
    formatRupiah(pratinjauCara(tagihan, cara).get(orangId) ?? 0);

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
