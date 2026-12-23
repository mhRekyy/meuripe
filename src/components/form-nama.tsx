"use client";

import { useState, type FormEvent } from "react";
import { namaSudahAda, type TagihanSementara } from "@/lib/tagihan";
import { KolomInput } from "./kolom-input";
import { Tombol } from "./tombol";

export function FormNama({
  tagihan,
  label,
  tombol,
  onNama,
}: {
  tagihan: TagihanSementara;
  label: string;
  tombol: string;
  onNama: (nama: string) => void;
}) {
  const [nama, setNama] = useState("");
  const [error, setError] = useState<string>();

  function kirim(e: FormEvent) {
    e.preventDefault();
    if (nama.trim() === "") return setError("Isi namanya dulu.");
    if (namaSudahAda(tagihan, nama)) {
      return setError(`${nama.trim()} sudah ada. Pakai nama lain.`);
    }
    onNama(nama);
  }

  return (
    <form onSubmit={kirim} noValidate>
      <KolomInput
        label={label}
        placeholder="Budi"
        autoComplete="off"
        maxLength={60}
        value={nama}
        onChange={({ target }) => {
          setNama(target.value);
          setError(undefined);
        }}
        error={error}
      />
      <Tombol type="submit" className="mt-6 w-full">
        {tombol}
      </Tombol>
    </form>
  );
}
