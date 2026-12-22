import { Bike, LayoutGrid, Landmark, MonitorSmartphone, Smartphone, Tablet, Wallet } from "lucide-react";
import Link from "next/link";
import { PageHead } from "@/components/shell";
import { buttonClass } from "@/components/ui";

export const metadata = { title: "Panduan" };

const SURFACES = [
  {
    icon: Smartphone,
    who: "Siswa dan guru (pembeli)",
    where: "Aplikasi ponsel",
    does: "Lihat menu 17 booth, pesan untuk Istirahat 1 atau 2, bayar dengan koin, pilih ambil sendiri atau antar ke kelas, isi ulang koin lewat QRIS sekolah.",
  },
  {
    icon: Bike,
    who: "Siswa driver",
    where: "Aplikasi ponsel, mode driver",
    does: "Daftar jadi driver, ambil tugas antar, bawa pesanan dari booth ke kelas, tutup dengan kode serah dari pembeli, terima ongkir.",
  },
  {
    icon: Tablet,
    who: "Penjaga booth",
    where: "Web di tablet booth",
    does: "Papan pesanan per slot, terima atau tolak, tandai siap, atur stok menu dan kapasitas per istirahat, lihat rekap penjualan.",
  },
  {
    icon: Landmark,
    who: "Admin sekolah",
    where: "Web di laptop",
    does: "Validasi isi ulang QRIS, setujui driver baru, periksa buku besar koin, laporan penjualan dan beban slot.",
  },
];

const DAY = [
  ["06.45", "Nadia mengisi ulang 50 koin lewat QRIS sekolah dan mengirim bukti dari ponsel."],
  ["07.05", "Pak Dimas memvalidasi isi ulang di web. Koin langsung masuk, tercatat di buku besar."],
  ["08.40", "Di sela pelajaran, Nadia memesan roti bakar untuk Istirahat 1, diantar ke kelas. Koin ditahan, belum dibayar ke booth."],
  ["09.12", "Tablet booth berbunyi. Penjaga menerima, lalu menyiapkan. Rekap porsi menunjukkan berapa yang harus dibuat."],
  ["09.30", "Pemesanan untuk Istirahat 1 ditutup. Dapur punya 15 menit sebelum bel tanpa pesanan baru masuk."],
  ["09.40", "Roti bakar siap. Tugas antar terbit, Raka mengambilnya, menjemput di booth, dan berjalan ke kelas."],
  ["09.46", "Nadia membacakan kode serah empat angka. Pesanan selesai, koin cair ke booth dan ongkir ke Raka."],
];

const LINKS = [
  ["Pesanan", "Dibuat di ponsel pembeli, muncul di papan booth, lalu di daftar tugas driver. Satu status, tiga layar."],
  ["Koin", "Isi ulang divalidasi di web, saldo terbaca di ponsel. Semua perpindahan lewat buku besar yang sama."],
  ["Kapasitas", "Diatur penjaga di web. Ponsel pembeli menolak slot yang penuh sebelum pembeli membayar."],
  ["Menu habis", "Ditandai di web, langsung hilang dari pilihan di ponsel."],
];

const NEXT = [
  "Pembayaran QRIS otomatis lewat penyedia pembayaran, supaya isi ulang tidak perlu divalidasi manual.",
  "Notifikasi dorong ke ponsel saat pesanan siap atau driver tiba.",
  "Akun wali murid untuk memantau saldo dan riwayat jajan anak, dengan batas belanja harian.",
  "Rating booth dan laporan masalah pesanan (salah menu, terlambat).",
  "Sinkronisasi lintas perangkat lewat server. Di versi ini web dan ponsel memakai salinan data masing-masing dari seed yang sama; di ponsel, sisi booth dan persetujuan isi ulang berjalan otomatis beberapa detik kemudian supaya alurnya terlihat utuh.",
];

export default function GuidePage() {
  return (
    <>
      <PageHead
        eyebrow="Panduan"
        title="Jajanin dalam lima menit"
        note="Pesan di jam pelajaran, ambil saat istirahat. Antrean kantin pindah ke sebelum bel, bukan sesudahnya."
        actions={
          <Link href="/demo" className={buttonClass("primary", "lg")}>
            <MonitorSmartphone size={18} aria-hidden /> Buka Mode Demo 3 Layar
          </Link>
        }
      />
      <div className="max-w-[1180px] space-y-12 px-10 pb-20 max-[1100px]:px-6">
        <section aria-labelledby="untuk-apa" className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 max-[1180px]:grid-cols-1">
          <div>
            <h2 id="untuk-apa" className="text-[24px] font-extrabold">
              Untuk apa
            </h2>
            <p className="mt-3 text-[15.5px] leading-7">
              Istirahat sekolah hanya 20 menit. Separuhnya habis untuk mengantre di booth yang sama. Jajanin memindahkan pemesanan ke jam pelajaran:
              siswa memesan untuk slot istirahat tertentu, booth tahu persis berapa porsi yang harus siap, dan yang malas turun bisa minta diantar
              teman yang jadi driver.
            </p>
            <p className="mt-3 text-[15.5px] leading-7">
              Pembayaran memakai <strong>koin sekolah</strong> (1 koin = Rp1.000). Koin pembeli ditahan saat memesan dan baru cair ke booth ketika
              pesanan selesai. Kalau ditolak atau batal, koin kembali utuh.
            </p>
          </div>
          <div className="card grid grid-cols-3 divide-x-2 divide-ink/10 self-start p-0">
            {[
              ["17", "booth makanan dan minuman"],
              ["2", "slot istirahat per hari"],
              ["3", "peran yang tersambung: pembeli, booth, driver"],
            ].map(([n, label]) => (
              <div key={label} className="p-5">
                <p className="font-display text-[40px] font-extrabold leading-none">{n}</p>
                <p className="mt-2 text-[13px] leading-5 text-muted">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="siapa">
          <h2 id="siapa" className="text-[24px] font-extrabold">
            Siapa memakai yang mana
          </h2>
          <p className="mt-1 text-muted">Yang bergerak memakai ponsel. Yang bekerja di meja atau konter memakai web.</p>
          <div className="mt-5 grid grid-cols-2 gap-5 max-[1180px]:grid-cols-1">
            {SURFACES.map((s) => (
              <article key={s.who} className="card flex gap-4 p-5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-sm border-2 border-ink bg-sun">
                  <s.icon size={21} aria-hidden />
                </span>
                <div>
                  <h3 className="text-[18px] font-extrabold">{s.who}</h3>
                  <p className="label-mono mt-0.5">{s.where}</p>
                  <p className="mt-2 text-[14.5px] leading-6">{s.does}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="sehari" className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-8 max-[1180px]:grid-cols-1">
          <div>
            <h2 id="sehari" className="text-[24px] font-extrabold">
              Satu pagi di SMA Contoh Nusantara
            </h2>
            <ol className="mt-5 border-l-2 border-ink">
              {DAY.map(([time, text]) => (
                <li key={time} className="relative pb-5 pl-6 last:pb-0">
                  <span className="absolute -left-[7px] top-1.5 size-3 rounded-[2px] border-2 border-ink bg-sun" aria-hidden />
                  <p className="tabular font-mono text-[13px] font-medium text-chili-deep">{time}</p>
                  <p className="mt-0.5 text-[15px] leading-6">{text}</p>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h2 className="text-[24px] font-extrabold">Web dan ponsel tersambung lewat</h2>
            <dl className="card mt-5 divide-y-2 divide-ink/10 p-0">
              {LINKS.map(([term, body]) => (
                <div key={term} className="px-5 py-3.5">
                  <dt className="font-bold">{term}</dt>
                  <dd className="mt-0.5 text-[14px] leading-6 text-muted">{body}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-[14px] leading-6 text-muted">
              Di web, seluruh data berjalan di Postgres yang dijalankan langsung di browser, dengan aturan akses per peran yang sama seperti di server.
              Mode Demo 3 Layar memperlihatkan ketiganya bekerja bersamaan.
            </p>
          </div>
        </section>

        <section aria-labelledby="coba" className="grid grid-cols-3 gap-5 max-[1180px]:grid-cols-1">
          <h2 id="coba" className="col-span-full text-[24px] font-extrabold">
            Coba sendiri
          </h2>
          {[
            { icon: MonitorSmartphone, title: "Ikuti satu pesanan", body: "Pesan sebagai Nadia, terima di booth, antar sebagai Raka, tutup dengan kode serah.", href: "/demo", cta: "Mode Demo 3 Layar" },
            { icon: LayoutGrid, title: "Jaga booth", body: "Terima pesanan dengan Enter, tolak dengan X, pindah slot dengan 1 dan 2.", href: "/app/booth", cta: "Papan pesanan" },
            { icon: Wallet, title: "Validasi isi ulang", body: "Cocokkan bukti QRIS, setujui dengan A, lalu lihat dua baris baru di buku besar.", href: "/app/admin", cta: "Isi ulang" },
          ].map((c) => (
            <article key={c.title} className="card flex flex-col p-5">
              <c.icon size={22} aria-hidden className="text-chili-deep" />
              <h3 className="mt-3 text-[18px] font-extrabold">{c.title}</h3>
              <p className="mt-1.5 flex-1 text-[14.5px] leading-6 text-muted">{c.body}</p>
              <Link href={c.href} className={buttonClass("secondary", "md", "mt-4 self-start")}>
                {c.cta}
              </Link>
            </article>
          ))}
        </section>

        <section aria-labelledby="berikutnya" className="rounded-md border-2 border-dashed border-ink/40 bg-sheet/80 p-6">
          <h2 id="berikutnya" className="text-[24px] font-extrabold">
            Tahap berikutnya
          </h2>
          <p className="mt-1 text-muted">Sengaja belum dibuat di versi ini, supaya tidak ada tombol yang terlihat jalan padahal tidak.</p>
          <ul className="mt-4 grid grid-cols-2 gap-x-8 gap-y-2.5 max-[1180px]:grid-cols-1">
            {NEXT.map((n) => (
              <li key={n} className="flex gap-3 text-[14.5px] leading-6">
                <span className="mt-2.5 h-0.5 w-3 shrink-0 bg-chili" aria-hidden />
                {n}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
