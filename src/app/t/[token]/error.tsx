"use client";

import { Tombol } from "@/components/tombol";

export default function GagalMemuat({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-[36rem] flex-1 flex-col px-sisi pt-14">
      <h1 className="font-judul text-judul font-bold">Tagihan belum terbuka</h1>
      <p className="mt-2 mb-6 text-sekunder">
        Ada gangguan di server. Coba muat lagi sebentar lagi.
      </p>
      <Tombol
        onClick={() => {
          reset();
          location.reload();
        }}
      >
        Muat ulang
      </Tombol>
    </main>
  );
}
