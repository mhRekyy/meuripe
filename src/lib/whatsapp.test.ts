import { describe, expect, test } from "vitest";
import {
  linkWhatsApp,
  namaUntukPesan,
  pesanAjakan,
  pesanPengingat,
  pesanTongkrongan,
  type LinkPesan,
} from "./whatsapp";

const asal = "https://meuripe.test";
const token = "t".repeat(32);
const kelola = `kelola_${"r".repeat(32)}`;
const teman: LinkPesan = { jenis: "teman", token };
const tongkrongan: LinkPesan = { jenis: "tongkrongan", token };

describe("isi pesan", () => {
  test("link teman", () => {
    expect(pesanAjakan({ asal, token, pembayar: "Andi", total: 87_000 })).toBe(
      `Andi sudah bayarin dulu Rp87.000. Isi pesananmu di sini ya: ${asal}/t/${token}`,
    );
  });

  test("link tongkrongan", () => {
    expect(pesanTongkrongan({ asal, token })).toContain(`${asal}/g/${token}`);
  });

  test("pengingat dari satu tagihan", () => {
    const utang = [
      { nama: "Budi", nominal: 23_000, bersih: false },
      { nama: "Citra", nominal: 15_000, bersih: false },
      { nama: "Dimas", nominal: 22_000, bersih: false },
    ];
    expect(pesanPengingat({ asal, link: teman, penerima: "Andi", utang })).toBe(
      [
        "Halo, ini yang belum lunas ke Andi:",
        "- Budi: Rp23.000",
        "- Citra: Rp15.000",
        "- Dimas: Rp22.000",
        "",
        `Kalau sudah ganti, tandai di sini ya: ${asal}/t/${token}`,
      ].join("\n"),
    );
  });

  test("pengingat lintas tagihan memakai saldo bersih dan link tongkrongan", () => {
    const utang = [
      { nama: "Budi", nominal: 8_000, bersih: true },
      { nama: "Citra", nominal: 15_000, bersih: false },
    ];
    expect(
      pesanPengingat({ asal, link: tongkrongan, penerima: "Andi", utang }),
    ).toBe(
      [
        "Halo, ini yang belum lunas ke Andi:",
        "- Budi: Rp8.000 (sudah dikurangi utang Andi ke Budi)",
        "- Citra: Rp15.000",
        "",
        `Rincian dan tanda sudah ganti ada di sini: ${asal}/g/${token}`,
      ].join("\n"),
    );
  });
});

describe("link kelola tidak pernah masuk ke pesan", () => {
  test("token kelola ditolak di semua jenis pesan", () => {
    const utang = [{ nama: "Budi", nominal: 1, bersih: false }];
    for (const rusak of [kelola, "", "x", `${token}/../k`, `${token}\n`]) {
      expect(() =>
        pesanAjakan({ asal, token: rusak, pembayar: "Andi", total: 1 }),
      ).toThrow();
      expect(() => pesanTongkrongan({ asal, token: rusak })).toThrow();
      for (const jenis of ["teman", "tongkrongan"] as const) {
        const link = { jenis, token: rusak };
        expect(() =>
          pesanPengingat({ asal, link, penerima: "Andi", utang }),
        ).toThrow();
      }
    }
  });

  test("jenis link lain ditolak, juga nama bawaan objek", () => {
    for (const jenis of ["kelola", "k", "constructor", "toString"]) {
      const link = { jenis, token } as unknown as LinkPesan;
      expect(() =>
        pesanPengingat({ asal, link, penerima: "Andi", utang: [] }),
      ).toThrow();
    }
  });

  test("link kelola yang diselipkan lewat nama dibuang", () => {
    for (const nama of [
      `Budi ${asal}/kelola#${kelola}`,
      `Budi meuripe.test/kelola#${kelola}`,
      `Budi ${kelola}`,
      `Budi\n${asal}/kelola#${kelola}`,
    ]) {
      const pesan = [
        pesanAjakan({ asal, token, pembayar: nama, total: 1 }),
        pesanPengingat({
          asal,
          link: teman,
          penerima: nama,
          utang: [{ nama, nominal: 1, bersih: true }],
        }),
      ].join("\n");
      expect(pesan).not.toContain(kelola);
      expect(pesan).not.toContain("r".repeat(20));
      expect(pesan.match(/https?:/g)).toHaveLength(2);
    }
  });
});

describe("nama di pesan", () => {
  test("nama biasa tetap utuh, termasuk yang memuat /k/", () => {
    for (const nama of ["Budi", "Budi /k/ Santoso", "A/k/a Budi", "Ibu Ani (RT 3)"]) {
      expect(namaUntukPesan(nama)).toBe(nama);
      const pesan = pesanAjakan({ asal, token, pembayar: nama, total: 1 });
      expect(pesan.startsWith(`${nama} sudah`)).toBe(true);
    }
  });

  test("baris baru dan karakter tak terlihat tidak bisa memalsukan baris", () => {
    expect(namaUntukPesan("Budi\n- Citra: Rp1\r\n\u2028x\u200b\u202ey")).toBe(
      "Budi - Citra: Rp1 xy",
    );
  });

  test("URL dibuang, dan domain polos tidak jadi tautan", () => {
    expect(namaUntukPesan("Budi https://jahat.example/a?b=1 ganteng")).toBe("Budi ganteng");
    expect(namaUntukPesan("Budi www.jahat.example")).toBe("Budi");
    expect(namaUntukPesan("Budi jahat.example/masuk")).toBe("Budi");
    expect(namaUntukPesan("Moh.Ali")).toBe("Moh. Ali");
    expect(namaUntukPesan("https://jahat.example")).toBe("Teman");
  });

  test("nama panjang dipotong tanpa merusak emoji", () => {
    const hasil = namaUntukPesan("😀".repeat(60));
    expect([...hasil]).toHaveLength(40);
    expect(hasil).toBe(`${"😀".repeat(39)}…`);
  });
});

test("isi pesan utuh di alamat WhatsApp", () => {
  const pesan = pesanTongkrongan({ asal, token });
  const url = new URL(linkWhatsApp(pesan));
  expect(url.host).toBe("wa.me");
  expect(url.searchParams.get("text")).toBe(pesan);
});
