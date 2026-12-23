import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import { LayarMemuat } from "@/components/layar-memuat";
import { PerpindahanLayar } from "@/components/perpindahan-layar";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Meuripé",
  description: "Bayarin dulu, beres belakangan.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // Ekstensi browser (misalnya pengubah kursor) bisa menambah atribut ke <html>
  // dan <body> sebelum React aktif. suppressHydrationWarning hanya mengabaikan
  // beda atribut di dua elemen ini; isi halaman tetap diperiksa.
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${jakarta.variable} ${bricolage.variable} h-full antialiased`}
    >
      <body className="flex min-h-dvh flex-col" suppressHydrationWarning>
        {/* Alamat tagihan baru diketahui saat halaman diminta. */}
        <Suspense fallback={<LayarMemuat />}>
          <PerpindahanLayar>{children}</PerpindahanLayar>
        </Suspense>
      </body>
    </html>
  );
}
