import "server-only";
import { z } from "zod";
import { JUMLAH_MAKSIMAL, type Perintah } from "../tagihan";
import type { PerintahSaldo } from "../tongkrongan";
import { kelolaValid } from "./token";

const NOMINAL_MAKSIMAL = 9_999_999_999;

const id = z.uuid();
const nominal = z.int().min(0).max(NOMINAL_MAKSIMAL);
const nominalPositif = nominal.min(1);
const nama = z
  .string()
  .transform((teks) => teks.trim().replace(/\s+/g, " "))
  .pipe(z.string().min(1).max(60));

export const skemaPerintah: z.ZodType<Perintah> = z.discriminatedUnion(
  "jenis",
  [
    z.strictObject({
      jenis: z.literal("ubah-jumlah"),
      orangId: id,
      menuId: id,
      beda: z.int().min(-JUMLAH_MAKSIMAL).max(JUMLAH_MAKSIMAL),
    }),
    z.strictObject({ jenis: z.literal("tambah-orang"), id, nama }),
    z.strictObject({
      jenis: z.literal("tambah-menu"),
      id,
      orangId: id,
      nama,
      harga: nominal,
    }),
    // Tanggungan bisa lebih besar dari satu nominal karena menjumlah banyak item.
    z.strictObject({
      jenis: z.literal("tandai"),
      orangId: id,
      nominal: z.int().min(1),
    }),
    z.strictObject({ jenis: z.literal("batalkan"), orangId: id }),
    z.strictObject({
      jenis: z.literal("konfirmasi"),
      orangId: id,
      nominal: z.int().min(1),
    }),
    z.strictObject({
      jenis: z.literal("pilih-cara"),
      cara: z.discriminatedUnion("cara", [
        z.strictObject({ cara: z.literal("ditanggung-pembayar") }),
        z.strictObject({ cara: z.literal("dibagi-rata") }),
        z.strictObject({ cara: z.literal("dibebankan"), orangId: id }),
      ]),
    }),
    z.strictObject({ jenis: z.literal("pilih-nama"), orangId: id.nullable() }),
    z.strictObject({ jenis: z.literal("hapus") }),
  ],
);

export const skemaPerintahSaldo: z.ZodType<PerintahSaldo> =
  z.discriminatedUnion("jenis", [
    z.strictObject({
      jenis: z.literal("tandai"),
      dari: id,
      ke: id,
      nominal: z.int().min(1),
    }),
    z.strictObject({ jenis: z.literal("batalkan"), id }),
    z.strictObject({ jenis: z.literal("setujui-impas"), orang: id, lawan: id }),
    z.strictObject({
      jenis: z.literal("konfirmasi"),
      id,
      nominal: z.int().min(1),
    }),
  ]);

export const skemaGantiLink = z.discriminatedUnion("jenis", [
  z.strictObject({ jenis: z.literal("kelola"), orang: id }),
  z.strictObject({ jenis: z.literal("tongkrongan") }),
]);

/** Isi yang salah bentuk ditolak sebelum menyentuh database. */
export const skemaKelola = z.strictObject({
  jenis: z.enum(["lihat", "aktifkan"]),
  token: z.string().refine(kelolaValid),
});

export const skemaTagihanBaru = z.strictObject({
  nama,
  total: nominalPositif,
  infoBayar: z.string().trim().max(120),
});
