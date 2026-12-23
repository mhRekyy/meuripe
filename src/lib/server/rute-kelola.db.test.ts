// Rute link kelola dan pesan, diuji lewat permintaan HTTP seperti dari browser.
import { NextRequest } from "next/server";
import { afterAll, describe, expect, test, vi } from "vitest";
import { POST as ganti } from "@/app/g/[token]/ganti/route";
import { POST as kelola } from "@/app/kelola/data/route";
import { GET as simpan } from "@/app/kelola/simpan/route";
import { GET as pengingat } from "@/app/t/[token]/pengingat/route";
import { GET as keTongkrongan } from "@/app/t/[token]/tongkrongan/route";
import { database } from "./supabase";
import { aksesDariKelola, buatTagihan } from "./tagihan-db";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  throw new Error("Tes ini hanya boleh jalan di Supabase lokal.");
}

const asal = "http://localhost:3000";
const dibuat: string[] = [];

function minta(jalur: string, isi?: object, cookie = "", origin = asal) {
  return new NextRequest(`${asal}${jalur}`, {
    method: isi ? "POST" : "GET",
    headers: {
      host: "localhost:3000",
      cookie,
      ...(isi && { origin, "content-type": "application/json" }),
    },
    ...(isi && { body: JSON.stringify(isi) }),
  });
}

async function siapkan() {
  const { token, kelola } = await buatTagihan({ nama: "Andi", total: 9_000, infoBayar: "" });
  const akses = (await aksesDariKelola(kelola))!;
  dibuat.push(akses.orangId);
  return { token, kelola, akses, cookie: `kelola_${akses.orangId}=${kelola}` };
}

const params = <T extends object>(isi: T) => ({ params: Promise.resolve(isi) });

afterAll(async () => {
  for (const orang of dibuat) {
    const { data } = await database()
      .from("orang")
      .select("tongkrongan_id")
      .eq("id", orang)
      .single();
    const id = data!.tongkrongan_id;
    await database().from("tagihan").delete().eq("tongkrongan_id", id);
    await database().from("tongkrongan").delete().eq("id", id);
  }
});

describe("mengaktifkan link kelola", () => {
  test("melihat nama tidak memberi akses, tombol aktifkan baru memberi", async () => {
    const t = await siapkan();
    const lihat = await kelola(minta("/kelola/data", { jenis: "lihat", token: t.kelola }));
    expect(await lihat.json()).toEqual({
      pembayar: "Andi",
      namaTongkrongan: "Tongkrongan Andi",
    });
    expect(lihat.headers.get("set-cookie")).toBeNull();
    expect(lihat.headers.get("cache-control")).toBe("no-store");

    const aktif = await kelola(minta("/kelola/data", { jenis: "aktifkan", token: t.kelola }));
    const teks = await aktif.text();
    expect(JSON.parse(teks)).toEqual({ tongkrongan: t.akses.tongkrongan });
    expect(teks).not.toContain(t.kelola);
    const cookie = aktif.headers.get("set-cookie")!;
    expect(cookie).toContain(t.cookie);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=lax/i);
  });

  test("link salah, link lama, dan situs lain ditolak tanpa mencatat token", async () => {
    const t = await siapkan();
    const catatan = [
      vi.spyOn(console, "error").mockImplementation(() => {}),
      vi.spyOn(console, "log").mockImplementation(() => {}),
      vi.spyOn(console, "warn").mockImplementation(() => {}),
    ];
    const coba = async (token: string, origin?: string) => {
      const isi = { jenis: "aktifkan", token };
      const jawaban = await kelola(minta("/kelola/data", isi, "", origin));
      expect(jawaban.headers.get("set-cookie")).toBeNull();
      return jawaban.status;
    };
    expect(await coba(`kelola_${"x".repeat(32)}`)).toBe(404);
    expect(await coba(t.token)).toBe(400);
    expect(await coba(t.kelola, "https://jahat.example")).toBe(403);
    const keluaran = JSON.stringify(catatan.map((c) => c.mock.calls));
    catatan.forEach((c) => c.mockRestore());
    expect(keluaran).not.toContain(t.kelola);
  });
});

describe("link kelola di pesan", () => {
  test("hanya ada di pesan untuk disimpan sendiri, setelah tanda #", async () => {
    const t = await siapkan();
    const jawaban = await simpan(minta(`/kelola/simpan?orang=${t.akses.orangId}`, undefined, t.cookie));
    const tujuan = new URL(jawaban.headers.get("location")!);
    expect(tujuan.host).toBe("wa.me");
    const pesan = tujuan.searchParams.get("text")!;
    expect(pesan).toContain(`${asal}/kelola#${t.kelola}`);
    expect(pesan).toContain("RAHASIA");

    const tanpaCookie = await simpan(minta(`/kelola/simpan?orang=${t.akses.orangId}`));
    expect(tanpaCookie.headers.get("location")).toBe(`${asal}/kelola`);
  });

  test("jawaban pengingat dan tongkrongan tidak pernah memuatnya", async () => {
    const t = await siapkan();
    const p = params({ token: t.token });
    const milik = await pengingat(minta(`/t/${t.token}/pengingat`, undefined, t.cookie), p);
    expect(milik.status).toBe(200);
    expect(await milik.text()).not.toContain("kelola_");
    expect((await pengingat(minta(`/t/${t.token}/pengingat`), p)).status).toBe(403);

    const jalur = `/t/${t.token}/tongkrongan`;
    const pembayar = await keTongkrongan(minta(jalur, undefined, t.cookie), p);
    expect(pembayar.headers.get("location")).toBe(`${asal}/g/${t.akses.tongkrongan}`);
    const teman = await keTongkrongan(minta(jalur), p);
    expect(teman.headers.get("location")).toBe(`${asal}/t/${t.token}`);
  });
});

test("ganti link kelola: token baru hanya ada di cookie", async () => {
  const t = await siapkan();
  const p = params({ token: t.akses.tongkrongan });
  const isi = { jenis: "kelola", orang: t.akses.orangId };
  const jalur = `/g/${t.akses.tongkrongan}/ganti`;
  expect((await ganti(minta(jalur, isi), p)).status).toBe(403);

  const jawaban = await ganti(minta(jalur, isi, t.cookie), p);
  expect(jawaban.status).toBe(200);
  expect(await jawaban.text()).not.toContain("kelola_");
  expect(jawaban.headers.get("set-cookie")).toContain(`kelola_${t.akses.orangId}=kelola_`);
  expect(await aksesDariKelola(t.kelola)).toBeNull();
});
