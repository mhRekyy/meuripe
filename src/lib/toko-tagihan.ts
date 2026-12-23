// Isi tagihan di browser. Tap langsung terlihat, lalu dikirim ke server satu per
// satu. Jawaban server selalu jadi patokan.
import {
  JUMLAH_MAKSIMAL,
  terapkan,
  terapkanTeman,
  type Perintah,
  type Potret,
} from "./tagihan";

export type Keadaan = {
  /** `null` berarti tagihannya sudah dihapus. */
  potret: Potret | null;
  galat?: string;
  /** Orang yang pesanannya sedang diisi di layar pembayar. */
  aktifId?: string;
};

export type Pengirim = {
  baca: () => Promise<Jawaban>;
  kirim: (perintah: Perintah) => Promise<Jawaban>;
};

export type Jawaban =
  | { hasil: "ada"; potret: Potret }
  | { hasil: "tidak-ada" }
  | { hasil: "galat"; kode: string };

const pesanGalat: Record<string, string> = {
  "nama-ada": "Nama itu sudah ada. Pilih dari daftar atau pakai nama lain.",
  berubah: "Tagihannya baru saja berubah. Cek nominalnya, lalu coba lagi.",
  "tidak-boleh": "Hanya yang bayarin yang bisa mengubah ini.",
  "terlalu-banyak": "Tagihan ini sudah penuh.",
  "sudah-dilunasi":
    "Tagihan ini sudah masuk pelunasan saldo, jadi tidak bisa dihapus.",
};
const pesanGagal = "Belum tersimpan. Cek koneksimu, lalu coba lagi.";

function terapkanSemua(potret: Potret, perintah: Perintah[]): Potret {
  return potret.peran === "pembayar"
    ? { ...potret, data: perintah.reduce(terapkan, potret.data) }
    : { ...potret, data: perintah.reduce(terapkanTeman, potret.data) };
}

export function buatToko(awal: Potret, pengirim: Pengirim) {
  let potret: Potret | null = awal;
  let galat: string | undefined;
  let aktifId: string | undefined;
  let antrean: Perintah[] = [];
  let mengirim: Perintah | null = null;
  let nomorKirim = 0;
  let versiSinyal = 0;
  let tampil: Keadaan = { potret };
  const pendengar = new Set<() => void>();

  function siarkan() {
    const tertunda = mengirim ? [mengirim, ...antrean] : antrean;
    tampil = { potret: potret && terapkanSemua(potret, tertunda), galat, aktifId };
    pendengar.forEach((beriTahu) => beriTahu());
  }

  function terima(jawaban: Jawaban) {
    if (jawaban.hasil === "tidak-ada") {
      potret = null;
      antrean = [];
    } else if (
      jawaban.hasil === "ada" &&
      potret &&
      jawaban.potret.versi >= potret.versi
    ) {
      potret = jawaban.potret;
    }
  }

  async function muat() {
    const nomor = nomorKirim;
    const jawaban = await pengirim
      .baca()
      .catch((): Jawaban => ({ hasil: "galat", kode: "gagal" }));
    // Ada perubahan yang dikirim setelah pembacaan dimulai, jadi hasilnya bisa
    // tertinggal. Pembacaan diulang setelah antrean kosong.
    if (nomor !== nomorKirim) return;
    terima(jawaban);
    siarkan();
  }

  async function kirimAntrean() {
    if (mengirim) return;
    let perluMuat = false;
    while (antrean.length > 0) {
      mengirim = antrean.shift()!;
      nomorKirim++;
      const jawaban = await pengirim
        .kirim(mengirim)
        .catch((): Jawaban => ({ hasil: "galat", kode: "gagal" }));
      mengirim = null;
      if (jawaban.hasil === "galat") {
        // Tidak dikirim ulang otomatis: bisa saja sudah tersimpan tetapi
        // jawabannya hilang. Isi terbaru dibaca dari server.
        antrean = [];
        galat = pesanGalat[jawaban.kode] ?? pesanGagal;
        perluMuat = true;
      }
      terima(jawaban);
      siarkan();
    }
    if (perluMuat || (potret && versiSinyal > potret.versi)) await muat();
  }

  return {
    ambil: () => tampil,
    dengarkan(beriTahu: () => void) {
      pendengar.add(beriTahu);
      return () => void pendengar.delete(beriTahu);
    },
    kirim(perintah: Perintah) {
      if (!potret) return;
      const akhir = antrean.at(-1);
      // Tap dua kali pada aksi yang sama cukup dikirim sekali.
      if (
        perintah.jenis !== "ubah-jumlah" &&
        JSON.stringify(akhir ?? mengirim) === JSON.stringify(perintah)
      ) {
        return;
      }
      galat = undefined;
      if (
        perintah.jenis === "ubah-jumlah" &&
        akhir?.jenis === "ubah-jumlah" &&
        akhir.orangId === perintah.orangId &&
        akhir.menuId === perintah.menuId &&
        Math.sign(akhir.beda) === Math.sign(perintah.beda) &&
        Math.abs(akhir.beda + perintah.beda) <= JUMLAH_MAKSIMAL
      ) {
        // Tap beruntun digabung selama tap pertama masih dikirim.
        antrean = [
          ...antrean.slice(0, -1),
          { ...akhir, beda: akhir.beda + perintah.beda },
        ];
      } else {
        antrean = [...antrean, perintah];
      }
      siarkan();
      void kirimAntrean();
    },
    /** Sinyal dari layar lain. Versi yang sudah dimiliki diabaikan. */
    sinyal(versi: number) {
      versiSinyal = Math.max(versiSinyal, versi);
      if (!mengirim && potret && versi > potret.versi) void muat();
    },
    muat() {
      if (!mengirim && potret) void muat();
    },
    pilihOrang(id: string) {
      aktifId = id;
      siarkan();
    },
    tutupGalat() {
      galat = undefined;
      siarkan();
    },
    /** Data dari server saat halaman dibuka lagi. */
    terimaAwal(baru: Potret) {
      if (mengirim || (potret && baru.versi <= potret.versi)) return;
      potret = baru;
      siarkan();
    },
  };
}

export type Toko = ReturnType<typeof buatToko>;
