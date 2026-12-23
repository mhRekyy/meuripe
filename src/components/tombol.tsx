import Link from "next/link";
import type { ComponentProps } from "react";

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

export function TautanTombol({
  jenis = "utama",
  className = "",
  ...props
}: ComponentProps<typeof Link> & Jenis) {
  return <Link className={kelas(jenis, className)} {...props} />;
}
