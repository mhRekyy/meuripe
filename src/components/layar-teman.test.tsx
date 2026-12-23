import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { KonteksTagihan } from "@/lib/pakai-tagihan";
import type { DataTeman } from "@/lib/tagihan";
import { buatToko } from "@/lib/toko-tagihan";
import { LayarTeman } from "./layar-teman";

test("pembayar yang membuka link di browser lain diberi tahu caranya", () => {
  const data: DataTeman = {
    pembayar: "Andi",
    infoBayar: "",
    teman: [],
    kenalan: [],
    menu: [],
    saya: null,
  };
  const potret = { peran: "teman" as const, data, versi: 1, kanal: "k" };
  const tidakDipakai = () => Promise.reject(new Error("tidak dipakai"));
  const toko = buatToko(potret, { baca: tidakDipakai, kirim: tidakDipakai });
  const html = renderToStaticMarkup(
    <KonteksTagihan value={{ token: "x", toko }}>
      <LayarTeman data={data} />
    </KonteksTagihan>,
  );
  expect(html).toContain("Kamu Andi?");
  expect(html).toContain("link kelola yang kamu simpan");
});
