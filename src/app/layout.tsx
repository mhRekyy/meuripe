import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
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
  return (
    <html
      lang="id"
      className={`${jakarta.variable} ${bricolage.variable} h-full antialiased`}
    >
      <body className="flex min-h-dvh flex-col">
        <PerpindahanLayar>{children}</PerpindahanLayar>
      </body>
    </html>
  );
}
