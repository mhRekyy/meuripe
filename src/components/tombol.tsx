import Link from "next/link";
import type { ComponentProps } from "react";
import { TautanLayar } from "./tautan-layar";

const gaya = {
  utama: "bg-teks text-white",
  garis: "border border-garis-input",
  teks: "underline underline-offset-4",
};

type Jenis = { jenis?: keyof typeof gaya };

function kelas(jenis: keyof typeof gaya, tambahan: string) {
  return `tekan inline-flex min-h-tombol items-center justify-center rounded-tombol px-5 text-center text-isi font-semibold ${gaya[jenis]} ${tambahan}`;
}

export function Tombol({
  jenis = "utama",
  className = "",
  ...props
}: ComponentProps<"button"> & Jenis) {
  return (
    <button type="button" className={kelas(jenis, className)} {...props} />
  );
}

/** Ke layar lain di tagihan yang sama. */
export function TombolLayar({
  className = "",
  ...props
}: ComponentProps<typeof TautanLayar>) {
  return <TautanLayar className={kelas("utama", className)} {...props} />;
}

/** Ke luar aplikasi, misalnya WhatsApp. */
export function TombolLuar({
  jenis = "utama",
  className = "",
  ...props
}: ComponentProps<"a"> & Jenis) {
  return (
    <a
      target="_blank"
      rel="noreferrer"
      className={kelas(jenis, className)}
      {...props}
    />
  );
}

export function TautanTombol({
  jenis = "utama",
  className = "",
  ...props
}: ComponentProps<typeof Link> & Jenis) {
  return <Link className={kelas(jenis, className)} {...props} />;
}

/** Aksi pelengkap berbentuk teks. */
export const tautanTeks =
  "tekan flex min-h-sentuh items-center self-start pr-4 font-semibold underline underline-offset-4";
