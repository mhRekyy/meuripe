import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  bacaTongkrongan,
  ingatTongkrongan,
  periksaTongkrongan,
  sudahTersimpan,
  tandaiTersimpan,
} from "./terakhir";

const token = "g".repeat(32);
const KUNCI = "meuripe:tongkrongan";
let isi: Map<string, string>;

beforeEach(() => {
  isi = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => isi.get(k) ?? null,
    setItem: (k: string, v: string) => void isi.set(k, v),
    removeItem: (k: string) => void isi.delete(k),
  });
  ingatTongkrongan({ token, nama: "Tongkrongan Andi" });
});
afterEach(() => vi.unstubAllGlobals());

const jawaban = (status: number) =>
  vi.stubGlobal("fetch", async () => new Response("{}", { status }));

test("link yang sudah diganti dihapus dari ingatan", async () => {
  expect(bacaTongkrongan(isi.get(KUNCI)!)?.token).toBe(token);
  jawaban(404);
  expect(await periksaTongkrongan(token)).toBe(false);
  expect(isi.has(KUNCI)).toBe(false);
});

test("link yang berlaku, server galat, dan koneksi putus tidak menghapus", async () => {
  jawaban(200);
  expect(await periksaTongkrongan(token)).toBe(true);
  jawaban(500);
  expect(await periksaTongkrongan(token)).toBe(true);
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("putus")));
  expect(await periksaTongkrongan(token)).toBe(true);
  expect(isi.has(KUNCI)).toBe(true);
});

test("tongkrongan yang lebih baru tidak ikut terhapus", async () => {
  const baru = "b".repeat(32);
  vi.stubGlobal("fetch", async () => {
    ingatTongkrongan({ token: baru, nama: "Baru" });
    return new Response("{}", { status: 404 });
  });
  await periksaTongkrongan(token);
  expect(bacaTongkrongan(isi.get(KUNCI)!)?.token).toBe(baru);
});

test("token kelola dan isi rusak tidak pernah diingat", () => {
  isi.clear();
  ingatTongkrongan({ token: `kelola_${"r".repeat(32)}`, nama: "x" });
  expect(isi.size).toBe(0);
  for (const rusak of [null, "", "{", "[]", '{"token":"x","nama":"y"}']) {
    expect(bacaTongkrongan(rusak)).toBeNull();
  }
});

test("tanda link kelola tersimpan berlaku per orang dan bisa dicabut", () => {
  const cek = (id: string) =>
    sudahTersimpan(isi.get("meuripe:kelola-tersimpan") ?? null, id);
  expect(cek("andi")).toBe(false);
  tandaiTersimpan("andi", true);
  tandaiTersimpan("andi", true);
  tandaiTersimpan("budi", true);
  expect(isi.get("meuripe:kelola-tersimpan")).toBe("andi budi");
  // Link diganti: yang tersimpan sudah mati, jadi perlu diingatkan lagi.
  tandaiTersimpan("andi", false);
  expect([cek("andi"), cek("budi")]).toEqual([false, true]);
});
