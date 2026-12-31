import { AksiBeranda } from "@/components/aksi-beranda";
import { CobaPatungan } from "@/components/beranda/coba-patungan";
import { CobaSaldo } from "@/components/beranda/coba-saldo";
import { TautanTombol } from "@/components/tombol";

const langkah = [
  {
    judul: "Bayar, lalu ketik totalnya",
    isi: "Abang sudah nagih, kamu yang talangin. Isi nama dan total, terus kirim linknya ke grup.",
  },
  {
    judul: "Teman isi pesanannya sendiri",
    isi: "Mereka buka link, tulis nama, tap yang dipesan. Nggak perlu daftar atau pasang aplikasi.",
  },
  {
    judul: "Uangmu balik",
    isi: "Teman tandai sudah ganti, kamu konfirmasi. Yang belum bayar kelihatan dari daftarnya.",
  },
];

const tanya = [
  {
    tanya: "Uangnya lewat Meuripé?",
    jawab:
      "Nggak. Teman ganti langsung ke kamu, tunai atau transfer. Meuripé cuma mencatat siapa berutang berapa.",
  },
  {
    tanya: "Kalau ada yang lupa pesan apa?",
    jawab:
      "Selisihnya tetap kelihatan sampai ketemu. Kalau mentok, kamu bisa tanggung sendiri, bagi rata, atau bebankan ke satu orang.",
  },
  {
    tanya: "Teman bisa lihat pesanan orang lain?",
    jawab:
      "Di link tagihan, teman cuma melihat urusannya sendiri. Link tongkrongan memang terbuka untuk satu kelompok, jadi bagikan ke grup kalian saja.",
  },
  {
    tanya: "Kalau ganti HP?",
    jawab:
      "Simpan link kelolamu, lalu buka di HP baru. Tanpa link itu aksesmu nggak bisa dipulihkan, karena di sini memang nggak ada akun.",
  },
];

const bagian = "border-t border-garis py-16 md:py-24";
const judulBagian =
  "max-w-[18ch] font-judul text-tajuk font-bold tracking-tight text-balance";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[60rem] px-sisi">
      <section className="flex min-h-[88svh] flex-col sm:min-h-0 sm:pt-24 sm:pb-20">
        <div className="my-auto py-bagian sm:my-0 sm:pt-0 sm:pb-8">
          <h1 className="font-judul text-[clamp(4rem,20vw,9rem)] leading-none font-bold tracking-tight">
            Meuripé
          </h1>
          <p className="mt-6 font-judul text-judul font-bold">
            Bayarin dulu, beres belakangan.
          </p>
          <p className="mt-3 max-w-[38ch] text-sekunder">
            Satu orang talangin semeja, teman isi pesanannya sendiri lewat satu
            link. Meuripé yang ingat siapa belum ganti.
          </p>
        </div>
        <AksiBeranda />
      </section>

      <section className={bagian}>
        <CobaPatungan />
      </section>

      <section className={bagian}>
        <h2 className={judulBagian}>Yang talangin satu, yang lupa semeja</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
          {langkah.map(({ judul, isi }, i) => (
            <li key={judul} className="border-t-2 border-teks pt-4">
              <span className="font-judul text-judul font-bold tabular-nums">
                {i + 1}
              </span>
              <h3 className="mt-4 font-semibold">{judul}</h3>
              <p className="mt-2 text-sekunder">{isi}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={bagian}>
        <h2 className={judulBagian}>Besok gantian, utangnya saling potong</h2>
        <p className="mt-4 mb-10 max-w-[48ch] text-sekunder">
          Geser nominalnya. Meuripé menghitung sisa bersih kalian berdua, lalu
          menyiapkan pesan tagihan untuk WhatsApp. Kamu yang tekan kirim.
        </p>
        <CobaSaldo />
      </section>

      <section className={bagian}>
        <h2 className={judulBagian}>Yang biasanya ditanya</h2>
        <dl className="mt-10 grid gap-x-16 gap-y-8 md:grid-cols-2">
          {tanya.map(({ tanya, jawab }) => (
            <div key={tanya}>
              <dt className="font-semibold">{tanya}</dt>
              <dd className="mt-2 text-sekunder">{jawab}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={bagian}>
        <h2 className={judulBagian}>Abang sudah nagih tuh</h2>
        <TautanTombol href="/buat" className="mt-8 w-full sm:w-80">
          Buat tagihan
        </TautanTombol>
      </section>

      <footer className="border-t border-garis py-8 text-kecil text-sekunder">
        Meuripé, bahasa Aceh untuk patungan.
      </footer>
    </main>
  );
}
