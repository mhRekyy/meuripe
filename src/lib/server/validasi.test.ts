import { describe, expect, test } from "vitest";
import {
  buatKelola,
  buatToken,
  hashToken,
  kelolaValid,
  tokenValid,
} from "./token";
import { skemaPerintah, skemaTagihanBaru } from "./validasi";

const id = "3f0c5a52-7d3b-4a1e-9a44-1c2d3e4f5a6b";
const sah = (isi: unknown) => skemaPerintah.safeParse(isi).success;

describe("token", () => {
  test("berisi 192 bit acak dan selalu berbeda", () => {
    const token = Array.from({ length: 200 }, buatToken);
    expect(new Set(token).size).toBe(200);
    for (const t of token) {
      expect(tokenValid(t)).toBe(true);
      expect(Buffer.from(t, "base64url")).toHaveLength(24);
    }
  });

  test("link kelola dan link lain tidak bisa saling menggantikan", () => {
    const kelola = buatKelola();
    expect(kelolaValid(kelola)).toBe(true);
    expect(tokenValid(kelola)).toBe(false);
    for (const salah of [undefined, "", buatToken(), `${kelola}x`, hashToken(kelola)]) {
      expect(kelolaValid(salah)).toBe(false);
    }
  });
});

describe("perintah", () => {
  test("perubahan yang wajar diterima dan nama dirapikan", () => {
    expect(sah({ jenis: "ubah-jumlah", orangId: id, menuId: id, beda: -1 })).toBe(true);
    expect(
      skemaPerintah.parse({ jenis: "tambah-orang", id, nama: "  Budi   S " }),
    ).toMatchObject({ nama: "Budi S" });
  });

  test.each([-1, 1.5, NaN, Infinity, "9000", 10_000_000_000])(
    "harga %s ditolak",
    (harga) => {
      expect(
        sah({ jenis: "tambah-menu", id, orangId: id, nama: "Kopi", harga }),
      ).toBe(false);
    },
  );

  test("bentuk lain ditolak", () => {
    expect(sah(undefined)).toBe(false);
    expect(sah({ jenis: "entah" })).toBe(false);
    expect(sah({ jenis: "hapus", orangId: id })).toBe(false);
    expect(sah({ jenis: "tambah-orang", id, nama: "   " })).toBe(false);
    expect(sah({ jenis: "tambah-orang", id: "1", nama: "Budi" })).toBe(false);
    expect(sah({ jenis: "ubah-jumlah", orangId: id, menuId: id, beda: 100 })).toBe(false);
    expect(sah({ jenis: "tandai", orangId: id, nominal: 0 })).toBe(false);
    expect(sah({ jenis: "pilih-cara", cara: { cara: "dibebankan" } })).toBe(false);
  });

  test("tagihan baru butuh nama dan total lebih dari Rp0", () => {
    const baru = { nama: "Andi", total: 87_000, infoBayar: "" };
    expect(skemaTagihanBaru.safeParse(baru).success).toBe(true);
    for (const salah of [{ nama: "" }, { total: 0 }, { total: 1.5 }, { infoBayar: "x".repeat(121) }]) {
      expect(skemaTagihanBaru.safeParse({ ...baru, ...salah }).success).toBe(false);
    }
  });
});
