import type { Metadata } from "next";
import Link from "next/link";
import { JajaninMark, ScriptaLogo, buttonClass } from "@/components/ui";
import { PHOTO_CREDITS } from "@/lib/credits";

export const metadata: Metadata = {
  title: "Foto dan lisensi",
  description: "Sumber foto makanan, ikon, dan huruf yang dipakai Jajanin, beserta lisensinya.",
};

const fileLabel = (f: string) => f.replace(/-\d$/, "").replace(/-/g, " ");

export default function CreditsPage() {
  const files = PHOTO_CREDITS.reduce((a, c) => a + c.files.length, 0);
  return (
    <div className="min-h-dvh">
      <header className="canopy">
        <div className="mx-auto flex max-w-[1040px] items-center justify-between gap-4 px-8 py-4 max-[640px]:px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <JajaninMark size={32} />
            <span className="font-display text-[21px] font-extrabold tracking-tight">Jajanin</span>
          </Link>
          <Link href="/" className="text-[14px] font-semibold text-sheet/80 hover:text-sheet">
            Kembali ke halaman depan
          </Link>
        </div>
        <div className="mx-auto max-w-[1040px] px-8 pb-10 pt-6 max-[640px]:px-5 max-[640px]:pb-7">
          <h1 className="text-[44px] font-extrabold leading-[1.08] max-[640px]:text-[30px]">Foto dan lisensi</h1>
          <p className="mt-3 max-w-[640px] text-[16.5px] leading-7 text-sheet/80">
            Jajanin adalah proyek contoh. Nama sekolah, booth, siswa, dan angka di dalamnya fiktif. Foto makanan dan ikon berasal dari karya orang lain
            yang lisensinya mengizinkan dipakai seperti ini; daftarnya ada di bawah.
          </p>
        </div>
      </header>
      <div aria-hidden className="valance" />

      <main className="mx-auto max-w-[1040px] space-y-10 px-8 pb-20 pt-10 max-[640px]:px-5 max-[640px]:pt-7">
        <section aria-labelledby="foto" className="panel p-7 max-[640px]:p-5">
          <h2 id="foto" className="text-[26px] font-extrabold">
            Foto makanan dan booth
          </h2>
          <p className="mt-2 max-w-[680px] text-[15.5px] leading-7 text-ink-soft">
            {files} foto dari{" "}
            <a href="https://unsplash.com" className="font-semibold text-chili-deep underline underline-offset-2">
              Unsplash
            </a>
            , dipakai di bawah{" "}
            <a href="https://unsplash.com/license" className="font-semibold text-chili-deep underline underline-offset-2">
              Unsplash License
            </a>
            : boleh dipakai gratis, termasuk untuk proyek, tanpa wajib menyebut nama. Kami tetap menyebut setiap fotografer. Foto dipotong persegi untuk
            menu, dan versi lebar dari foto yang sama dipakai sebagai jendela booth. Tidak ada foto yang menampilkan wajah orang.
          </p>
          <ul className="mt-6 grid grid-cols-2 gap-x-8 border-t border-ink/10 max-[720px]:grid-cols-1">
            {PHOTO_CREDITS.map((c) => (
              <li key={c.profile} className="flex items-baseline justify-between gap-4 border-b border-ink/10 py-2.5 text-[14.5px]">
                <a href={c.profile} className="font-semibold hover:text-chili-deep hover:underline">
                  {c.name}
                </a>
                <span className="text-right text-muted">{c.files.map(fileLabel).join(", ")}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="lain" className="grid grid-cols-3 gap-5 max-[900px]:grid-cols-1">
          <h2 id="lain" className="col-span-full text-[26px] font-extrabold">
            Ikon, huruf, dan logo
          </h2>
          {[
            {
              title: "Ikon",
              body: "Ikon booth dan antarmuka dari Lucide, lisensi ISC. Set yang sama dipakai di web dan aplikasi ponsel.",
              href: "https://lucide.dev/license",
              link: "Lisensi Lucide",
            },
            {
              title: "Huruf",
              body: "Bricolage Grotesque, Hanken Grotesk, dan IBM Plex Mono, semuanya di bawah SIL Open Font License 1.1, lewat Google Fonts.",
              href: "https://openfontlicense.org",
              link: "SIL Open Font License",
            },
            {
              title: "Logo dan gambar",
              body: "Tanda Jajanin, jam dinding, deretan booth, dan pola di atap digambar sendiri oleh SCRIPTA Team untuk proyek ini.",
              href: "https://scripta.web.id",
              link: "scripta.web.id",
            },
          ].map((c) => (
            <article key={c.title} className="panel flex flex-col p-6">
              <h3 className="text-[19px] font-extrabold">{c.title}</h3>
              <p className="mt-2 flex-1 text-[14.5px] leading-6 text-ink-soft">{c.body}</p>
              <a href={c.href} className="mt-4 text-[14px] font-semibold text-chili-deep underline underline-offset-2">
                {c.link}
              </a>
            </article>
          ))}
        </section>

        <section className="flex flex-wrap items-center justify-between gap-5 rounded-md bg-ink px-7 py-6 text-sheet max-[640px]:px-5">
          <p className="flex max-w-[620px] items-center gap-4 text-[15px] leading-6 text-sheet/85">
            <ScriptaLogo size={40} bare />
            Ada foto yang menurutmu salah sumber atau milikmu? Kabari kami lewat scripta.web.id, akan kami ganti atau hapus.
          </p>
          <a href="https://scripta.web.id" className={buttonClass("sun", "md")}>
            Hubungi SCRIPTA
          </a>
        </section>
      </main>
    </div>
  );
}
