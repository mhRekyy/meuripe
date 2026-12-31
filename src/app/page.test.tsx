import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import Home from "./page";

test("halaman awal menampilkan nama produk dan tagline", () => {
  const html = renderToStaticMarkup(<Home />);

  expect(html).toContain("Meuripé");
  expect(html).toContain("Bayarin dulu, beres belakangan.");
});

test("contoh interaktif memakai angka PRD dan membuka tanpa data tersimpan", () => {
  const html = renderToStaticMarkup(<Home />);

  // 87.000 - (18.000 + 15.000 + 22.000), dan saldo 23.000 - 15.000.
  expect(html).toContain("Rp32.000");
  expect(html).toContain("Rp8.000");
  expect(html).toContain("Belum isi pesanan");
});
