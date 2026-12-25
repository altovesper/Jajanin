import { formatCoins, formatNumber, formatPercent, formatTime, toMinutes } from "@jajanin/domain";
import { Database, KeyRound, Landmark, MonitorSmartphone, ShieldCheck, Smartphone, Tablet } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { KioskRow, LiveSchoolClock, NowText, TimeLeft } from "@/components/canteen";
import { LedgerToy, SlotClock } from "@/components/landing/proof";
import { NOW_MINUTES } from "@/lib/clock";
import { JajaninMark, ScriptaLogo, buttonClass, cx } from "@/components/ui";
import { loadLandingData } from "@/lib/landing-data";

export default function Landing() {
  const d = loadLandingData();
  return (
    <div className="overflow-x-clip">
      <Nav />
      <Hero d={d} />
      <Problem />
      <Features d={d} />
      <Proof d={d} />
      <Surfaces />
      <HowItWorks d={d} />
      <Closing />
    </div>
  );
}

function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("wrap", className)}>{children}</div>;
}

function Nav() {
  return (
    <header className="sticky top-0 z-20 bg-ink text-sheet">
      <Container className="flex h-16 items-center justify-between gap-6 max-[640px]:h-14">
        <Link href="/" className="flex items-center gap-2.5">
          <JajaninMark size={34} />
          <span className="font-display text-[23px] font-extrabold tracking-tight">Jajanin</span>
        </Link>
        <nav className="flex items-center gap-1 text-[14px] font-semibold max-[900px]:hidden" aria-label="Bagian halaman">
          {[
            ["#masalah", "Masalah"],
            ["#fitur", "Solusi"],
            ["#bukti", "Bukti"],
            ["#cara-kerja", "Cara kerja"],
            ["/app/panduan", "Panduan"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="rounded-sm px-3 py-2 text-sheet/85 hover:bg-white/10 hover:text-sheet">
              {label}
            </a>
          ))}
        </nav>
        <Link href="/demo" className={buttonClass("sun", "md")}>
          Coba demo
        </Link>
      </Container>
    </header>
  );
}

function Hero({ d }: { d: ReturnType<typeof loadLandingData> }) {
  return (
    <section>
      <div className="canopy">
        <Container className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-center gap-12 pb-16 pt-16 max-[1000px]:grid-cols-1 max-[1000px]:gap-10 max-[640px]:pb-10 max-[640px]:pt-10">
          <div>
            <p className="text-[15px] font-semibold text-sun">
              {d.schoolName}, Senin pukul <NowText />. Bel {d.slotOne.name} berbunyi {formatTime(toMinutes(d.slotOne.startsAt))}.
            </p>
            <h1 className="mt-4 text-[clamp(42px,4.7vw,92px)] font-extrabold leading-[1.0] tracking-[-0.025em]">
              Pesan di jam pelajaran, ambil saat istirahat.
            </h1>
            <p className="mt-6 max-w-[600px] text-[clamp(16.5px,1.15vw,20px)] leading-[1.7] text-sheet/80 max-[640px]:text-[16.5px] max-[640px]:leading-7">
              Istirahat cuma 20 menit, separuhnya habis mengantre di booth yang sama. Jajanin memindahkan antrean ke sebelum bel: pesan dari ponsel,
              bayar dengan koin sekolah, ambil di booth atau diantar teman ke kelas.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/demo" className={buttonClass("sun", "lg", "text-[17px] font-bold !shadow-[4px_4px_0_#E4572E] hover:!shadow-[2px_2px_0_#E4572E] hover:translate-x-[2px] hover:translate-y-[2px]")}>
                <MonitorSmartphone size={19} aria-hidden /> Coba Mode Demo 3 Layar
              </Link>
              <Link href="/app/booth" className={buttonClass("secondary", "lg", "!border-sheet/45 !bg-transparent !text-sheet hover:!border-sheet hover:!bg-white/10")}>
                Buka konsol booth
              </Link>
            </div>
            <p className="mt-4 text-[13.5px] text-sheet/60">Berjalan langsung di browser. Tanpa daftar, tanpa unduh.</p>
          </div>

          <div className="relative mx-auto w-full max-w-[520px] pb-6 max-[1000px]:max-w-[400px]">
            <LiveSchoolClock cutoff={d.slotOne.cutoff} bell={d.slotOne.startsAt} size={300} className="mx-auto h-auto w-[clamp(230px,21vw,360px)]" />
            <p className="mt-6 max-w-[200px] text-[14px] leading-6 text-sheet/75 max-[640px]:mx-auto max-[640px]:max-w-[300px] max-[640px]:text-center">
              <span className="font-semibold text-sun">Kuning</span>: sisa waktu memesan, <TimeLeft to={d.slotOne.cutoff} className="font-semibold text-sheet" /> lagi. <span className="font-semibold text-[#ff8a63]">Oranye</span>: dapur memasak sampai bel.
            </p>
            <Ticket />
          </div>
        </Container>
      </div>
      <div aria-hidden className="valance" />
      <KioskRow
        hero
        className="pt-0"
        kiosks={d.kiosks}
        caption={`Lorong kantin ${d.schoolName} pukul ${formatTime(NOW_MINUTES)}. Kertas di jendela adalah pesanan ${d.slotOne.name} yang sudah masuk; papan Penuh dipasang begitu kuota dapur habis. Geser untuk melihat ${d.booths} booth.`}
      />
    </section>
  );
}

/** The order ticket from the buyer's phone, pinned beside the clock. */
function Ticket() {
  return (
    <div className="slip pin-in absolute -right-4 bottom-[-12px] w-[214px] rotate-[4deg] p-4 pt-5 text-ink max-[1000px]:right-0 max-[640px]:static max-[640px]:mx-auto max-[640px]:mt-6 max-[640px]:w-[240px] max-[640px]:rotate-[-2deg]" aria-hidden>
      <span className="absolute inset-x-3 top-[7px] border-t-2 border-dotted border-ink/25" />
      <p className="text-[12.5px] font-semibold text-muted">Istirahat 1, antar ke kelas</p>
      <p className="mt-1 font-display text-[17px] font-extrabold leading-5">Roti Bakar 88</p>
      <p className="text-[13px] text-muted">1× Roti Bakar Cokelat Keju</p>
      <div className="mt-2.5 flex items-end justify-between">
        <div>
          <p className="text-[11.5px] text-muted">Kode serah</p>
          <p className="signage text-[30px] leading-8 tracking-[0.12em]">5661</p>
        </div>
        <span className="sticker px-2 py-0.5 text-[16px]">16 koin</span>
      </div>
    </div>
  );
}

function SectionHead({ title, body }: { title: string; body?: string }) {
  return (
    <div className="max-w-[720px]">
      <h2 className="text-[44px] font-extrabold leading-[1.08] tracking-[-0.015em] max-[640px]:text-[30px]">{title}</h2>
      {body ? <p className="mt-4 text-[17px] leading-7 text-ink-soft max-[640px]:text-[16px]">{body}</p> : null}
    </div>
  );
}

// Three classes of 36, one lunch box per student. Chili: served in a 15-minute
// break even at the slow rate (60 s each, two counters). Sun: served only at
// the fast rate (40 s). Outline: still in line when the bell rings.
function BreakQueue() {
  const classes = ["X-1", "X-2", "X-3"];
  return (
    <div className="space-y-4">
      {classes.map((name, c) => (
        <div key={name} className="flex items-center gap-4">
          <span className="w-10 shrink-0 font-mono text-[12px] text-muted">{name}</span>
          <svg viewBox="0 0 432 24" className="h-auto w-full" aria-hidden>
            {Array.from({ length: 36 }, (_, i) => {
              const n = c * 36 + i;
              const fill = n < 30 ? "#e4572e" : n < 45 ? "#ffc000" : "#fffdf8";
              return <rect key={i} x={i * 12 + 1} y="3" width="9" height="18" rx="1.5" fill={fill} stroke="#141f38" strokeWidth="1.5" />;
            })}
          </svg>
        </div>
      ))}
    </div>
  );
}

function Problem() {
  return (
    <section id="masalah" className="scroll-mt-20 border-b-2 border-ink bg-paper-deep py-24 max-[640px]:py-16">
      <Container>
        <SectionHead
          title="Bel berbunyi, antrean belum habis"
          body="Istirahat pertama biasanya 15 menit, dan hampir semua siswa berjalan ke kantin pada menit yang sama."
        />
        <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
          <figure className="rounded-md border-2 border-ink bg-sheet p-6 shadow-hard max-[640px]:p-4">
            <BreakQueue />
            <figcaption className="mt-6 grid gap-2 text-[13.5px] leading-5 text-ink-soft sm:grid-cols-3">
              <span className="flex items-center gap-2"><i className="inline-block size-3 border-[1.5px] border-ink bg-chili" />Terlayani, 60 detik per siswa</span>
              <span className="flex items-center gap-2"><i className="inline-block size-3 border-[1.5px] border-ink bg-sun" />Terlayani bila 40 detik</span>
              <span className="flex items-center gap-2"><i className="inline-block size-3 border-[1.5px] border-ink bg-sheet" />Masih antre saat bel</span>
            </figcaption>
          </figure>
          <div>
            <p className="font-display text-[clamp(28px,2.6vw,40px)] font-extrabold leading-[1.1]">
              Dua petugas hanya sempat melayani 30 sampai 45 siswa. Itu kira-kira satu kelas.
            </p>
            <p className="mt-4 text-[15px] leading-6 text-ink-soft">
              Pengamatan di satu kantin sekolah mencatat istirahat 15 menit, dua petugas, dan 40 sampai 60 detik untuk melayani satu siswa.
              Hitungan di atas memakai angka itu: 900 detik dibagi waktu layanan, dikali dua petugas. Satu kelas SMA berisi paling banyak 36
              siswa.
            </p>
            <p className="mt-3 text-[13px] leading-5 text-muted">
              <a className="underline underline-offset-2 hover:text-ink" href="https://jurnal.mifandimandiri.com/index.php/jannah/article/download/232/183/2546" target="_blank" rel="noopener noreferrer">
                Jurnal Jannah, Juli 2025
              </a>
              ; batas 36 siswa dari Permendikbud 22/2016 tentang Standar Proses. Ini satu sekolah, bukan angka nasional.
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}

function Features({ d }: { d: ReturnType<typeof loadLandingData> }) {
  const rows = [
    {
      n: "01",
      title: "Slot istirahat, bukan antrean",
      body: "Setiap booth menentukan berapa pesanan yang sanggup dibuat per istirahat. Saat penuh, pembeli diarahkan ke slot lain sebelum membayar. Booth tidak pernah menerima pesanan yang tidak bisa disiapkan tepat waktu.",
      facts: ["Pemesanan ditutup 15–20 menit sebelum bel", "Rekap porsi per slot untuk dapur", "Hampir penuh dan Penuh terlihat di ponsel pembeli"],
      shot: "/shots/web-board.png",
      alt: "Papan pesanan booth Soto Ayam Bu Sri dengan beban slot Istirahat 1",
    },
    {
      n: "02",
      title: "Dompet koin dengan buku besar",
      body: "Siswa mengisi ulang lewat QRIS sekolah, admin memvalidasi, koin masuk. Saat memesan, koin ditahan sekolah dan baru cair ke booth dan driver ketika pesanan selesai. Ditolak atau batal, koin kembali utuh.",
      facts: ["Catatan dua sisi, tidak pernah diedit", "Saldo dihitung dari catatan, bukan angka yang diubah", `${formatNumber(d.ledgerTransactions)} transaksi di data awal, jumlahnya ${d.ledgerSum} koin`],
      shot: "/shots/web-ledger.png",
      alt: "Buku besar koin di konsol admin sekolah",
    },
    {
      n: "03",
      title: "Mode Demo 3 Layar",
      body: "Satu pesanan diikuti dari tiga sudut sekaligus: ponsel Nadia yang memesan, tablet booth yang menyiapkan, ponsel Raka yang mengantar. Masing-masing memakai sesi dan hak aksesnya sendiri di basis data yang sama.",
      facts: ["Pesanan baru berbunyi di tablet booth", "Kode serah empat angka menutup pengantaran", "Buku besar bergerak di bawahnya, langsung"],
      shot: "/shots/web-demo.png",
      alt: "Tiga layar Jajanin dalam satu halaman",
    },
  ];
  return (
    <section id="fitur" className="scroll-mt-20 py-24 max-[640px]:py-16">
      <Container>
        <SectionHead title="Tiga hal yang membuat istirahat cukup lagi" />
        <div className="mt-16 space-y-24 max-[640px]:mt-10 max-[640px]:space-y-16">
          {rows.map((r, i) => (
            <article key={r.n} className={cx("grid items-center gap-12 grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)] max-[1000px]:grid-cols-1", i % 2 === 1 && "min-[1001px]:[&>*:first-child]:order-2")}>
              <div>
                <h3 className="text-[32px] font-extrabold leading-[1.15] max-[640px]:text-[26px]">{r.title}</h3>
                <p className="mt-4 text-[16.5px] leading-7 text-ink-soft">{r.body}</p>
                <ul className="mt-6 space-y-2.5">
                  {r.facts.map((f) => (
                    <li key={f} className="flex gap-3 text-[15px]">
                      <span className="mt-[9px] h-0.5 w-4 shrink-0 bg-chili" aria-hidden />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
              <figure className="overflow-hidden rounded-md border-2 border-ink bg-sheet shadow-hard-lg">
                <Image src={r.shot} alt={r.alt} width={1440} height={900} className="h-auto w-full" />
              </figure>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}

function Proof({ d }: { d: ReturnType<typeof loadLandingData> }) {
  const stats = [
    { value: formatNumber(d.weekOrders), label: `pesanan dalam ${d.weekDays} hari sekolah` },
    { value: formatCoins(d.weekCoins), label: "berpindah lewat buku besar" },
    { value: formatPercent(d.deliveryShare), label: "pesanan diantar driver siswa" },
    { value: `${d.medianReadyMinutes} menit`, label: "median dari bayar sampai siap" },
  ];
  return (
    <section id="bukti" className="scroll-mt-20 bg-sheet/75 py-24 max-[640px]:py-16">
      <Container>
        <SectionHead
          title="Aturannya bisa kamu coba di sini"
          body="Dua potongan di bawah memakai fungsi yang sama persis dengan aplikasi web dan ponsel, dari paket domain bersama."
        />
        <div className="mt-12 grid grid-cols-2 items-start gap-8 max-[1000px]:grid-cols-1">
          <SlotClock />
          <LedgerToy />
        </div>
        <div className="mt-16 grid grid-cols-4 border-y-2 border-ink max-[900px]:grid-cols-2 max-[640px]:mt-10">
          {stats.map((s, i) => (
            <div key={s.label} className={cx("px-6 py-7 max-[640px]:px-4 max-[640px]:py-5", i > 0 && "border-l-2 border-ink/15 max-[900px]:[&:nth-child(3)]:border-l-0")}>
              <p className="tabular font-display text-[40px] font-extrabold leading-none max-[640px]:text-[30px]">{s.value}</p>
              <p className="mt-2 text-[14px] leading-5 text-muted">{s.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[13px] text-muted">
          Dihitung dari data aplikasi demo: {d.schoolName}, {d.booths} booth, {d.menus} menu, {d.drivers} driver, Senin–Jumat 14–18 Des 2026. Booth
          tersibuk: {d.topBooth.name} ({d.topBooth.orders} pesanan).
        </p>
      </Container>
    </section>
  );
}

const PHONE_SHOTS = [
  { src: "/shots/mobile-beranda.webp", who: "Nadia, pembeli", caption: "Saldo koin, slot berikutnya, dan pesanan yang sedang berjalan." },
  { src: "/shots/mobile-booth.webp", who: "Nadia, pembeli", caption: "Menu satu booth dengan sisa kuota tiap istirahat." },
  { src: "/shots/mobile-tugas.webp", who: "Raka, driver", caption: "Tugas antar, kode serah, dan ongkir yang masuk ke dompet." },
];

function Surfaces() {
  return (
    <section id="permukaan" className="scroll-mt-20 py-24 max-[640px]:py-16">
      <Container>
        <SectionHead
          title="Ponsel untuk yang bergerak, web untuk yang di konter"
          body="Pembeli dan driver ada di kelas, lorong, dan lapangan, jadi mereka memakai aplikasi ponsel. Penjaga booth bekerja di tablet dekat wajan, admin sekolah di laptop TU. Tangkapan di bawah diambil dari emulator Android dan browser, bukan mockup."
        />
        <div className="mt-12 grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] items-start gap-10 max-[1100px]:grid-cols-1">
          <div>
            <p className="flex items-center gap-2 text-[15px] font-bold"><Smartphone size={17} aria-hidden /> Aplikasi ponsel, iOS dan Android</p>
            <div className="mt-5 grid grid-cols-3 gap-4 max-[640px]:gap-2.5">
              {PHONE_SHOTS.map((p) => (
                <figure key={p.src}>
                  <div className="overflow-hidden rounded-[22px] border-2 border-ink bg-ink p-1.5 shadow-hard">
                    <Image src={p.src} alt={`Aplikasi ponsel Jajanin: ${p.caption}`} width={360} height={800} className="h-auto w-full rounded-[16px]" />
                  </div>
                  <figcaption className="mt-3 text-[13.5px] leading-5">
                    <span className="font-semibold">{p.who}</span>
                    <span className="block text-ink-soft">{p.caption}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
          <div>
            <p className="flex items-center gap-2 text-[15px] font-bold"><Tablet size={17} aria-hidden /> Aplikasi web, tablet dan laptop</p>
            <figure className="mt-5 overflow-hidden rounded-md border-2 border-ink bg-sheet shadow-hard-lg">
              <Image src="/shots/web-board.png" alt="Papan pesanan booth di tablet" width={1440} height={900} className="h-auto w-full" />
            </figure>
            <dl className="mt-6 divide-y divide-ink/15 border-y-2 border-ink text-[15px]">
              {[
                ["Booth", "Papan pesanan berbunyi, tandai siap, atur menu, stok, dan kuota per slot."],
                ["Admin sekolah", "Validasi isi ulang koin, setujui driver baru, baca buku besar dan laporan."],
                ["Pembeli dan driver", "Semua lewat ponsel. Di web, alurnya bisa dicoba di Mode Demo 3 Layar."],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[140px_1fr] gap-4 py-3 max-[640px]:grid-cols-1 max-[640px]:gap-0.5">
                  <dt className="font-semibold">{k}</dt>
                  <dd className="text-ink-soft">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Container>
    </section>
  );
}

function HowItWorks({ d }: { d: ReturnType<typeof loadLandingData> }) {
  return (
    <section id="cara-kerja" className="scroll-mt-20 bg-sheet/75 py-24 max-[640px]:py-16">
      <Container>
        <SectionHead
          title="Satu aturan, dua permukaan"
          body="Yang bergerak memakai ponsel, yang bekerja di konter memakai web. Keduanya membaca aturan dari paket yang sama, jadi status, label, dan angka tidak pernah berbeda."
        />

        <div className="mt-12 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-8 max-[1000px]:grid-cols-1">
          <div className="card p-6 max-[640px]:p-4">
            <p className="font-display text-[19px] font-extrabold">Arsitektur</p>
            <div className="mt-5 grid grid-cols-2 gap-3 text-[14px] max-[480px]:grid-cols-1">
              <Box icon={Smartphone} title="Aplikasi ponsel" body="Expo, React Native. Pembeli dan driver." />
              <Box icon={Tablet} title="Aplikasi web" body="Next.js. Booth di tablet, admin di laptop." />
            </div>
            <Arrow />
            <Box icon={ShieldCheck} title="packages/domain" body="Mesin status pesanan, slot istirahat, posting buku besar, label. Diuji Vitest dan uji properti." wide />
            <Arrow />
            <Box icon={Database} title="Postgres + Row-Level Security" body="Skema Drizzle. Di web berjalan di browser lewat PGlite, dengan kebijakan akses yang sama seperti di server." wide />
          </div>

          <div className="space-y-5">
            <Rule
              icon={Landmark}
              title="Uang tidak pernah diedit"
              body="Koin hanya bergerak lewat transaksi dua sisi. Basis data menolak transaksi yang jumlahnya bukan nol dan dompet pembeli yang jadi minus, di akhir transaksi."
              code={`-- constraint trigger, DEFERRABLE INITIALLY DEFERRED\nIF tx_sum <> 0 THEN\n  RAISE EXCEPTION 'Transaksi koin tidak seimbang';`}
            />
            <Rule
              icon={KeyRound}
              title="Setiap orang hanya melihat bagiannya"
              body="Pembeli hanya melihat pesanannya, booth hanya pesanan booth-nya, driver hanya tugas yang tersedia dan miliknya. Kode serah tidak pernah terkirim ke driver."
              code={`-- can_see_order(), used by orders_visible\nOR (app_role() = 'booth_staff'\n    AND o.booth_id = app_booth_id())`}
            />
            <Rule
              icon={ShieldCheck}
              title="Status tidak bisa melompat"
              body={`Pemicu di basis data menolak perpindahan yang tidak ada di mesin status, misalnya dari Dibayar langsung ke Selesai. Semua perubahan tercatat. Data ${d.schoolName} terpisah dari sekolah lain.`}
            />
          </div>
        </div>
      </Container>
    </section>
  );
}

function Box({ icon: Icon, title, body, wide }: { icon: typeof Smartphone; title: string; body: string; wide?: boolean }) {
  return (
    <div className={cx("rounded-sm border-2 border-ink bg-paper/60 p-3.5", wide && "w-full")}>
      <p className="flex items-center gap-2 font-mono text-[13px] font-medium">
        <Icon size={16} aria-hidden className="text-chili-deep" /> {title}
      </p>
      <p className="mt-1 text-[13.5px] leading-5 text-muted">{body}</p>
    </div>
  );
}

function Arrow() {
  return (
    <div className="flex justify-center py-1.5" aria-hidden>
      <svg width="16" height="22" viewBox="0 0 16 22">
        <path d="M8 1v18M2 13l6 6 6-6" fill="none" stroke="#141F38" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function Rule({ icon: Icon, title, body, code }: { icon: typeof Smartphone; title: string; body: string; code?: string }) {
  return (
    <div className="border-l-4 border-sun pl-5">
      <h3 className="flex items-center gap-2 text-[19px] font-extrabold">
        <Icon size={19} aria-hidden /> {title}
      </h3>
      <p className="mt-1.5 text-[15px] leading-6 text-ink-soft">{body}</p>
      {code ? <pre className="mt-3 overflow-x-auto rounded-sm bg-ink px-4 py-3 font-mono text-[12.5px] leading-5 text-sun-soft">{code}</pre> : null}
    </div>
  );
}

function Closing() {
  const cols: [string, [string, string][]][] = [
    ["Coba", [["/demo", "Mode Demo 3 Layar"], ["/app/booth", "Konsol booth"], ["/app/admin", "Konsol admin"]]],
    ["Pelajari", [["#fitur", "Fitur"], ["#cara-kerja", "Cara kerja"], ["/app/panduan", "Panduan"]]],
    ["Tentang", [["/kredit", "Foto dan lisensi"], ["https://scripta.web.id", "scripta.web.id"]]],
  ];
  return (
    <footer className="canopy relative">
      <div aria-hidden className="valance rotate-180" />
      <Container className="pb-12 pt-16 max-[640px]:pt-12">
        <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-end gap-12 border-b border-sheet/15 pb-14 max-[1000px]:grid-cols-1 max-[1000px]:gap-8">
          <div>
            <p className="flex items-center gap-3 text-[15px] font-semibold text-sun">
              <ScriptaLogo size={40} /> Dibangun oleh SCRIPTA Team
            </p>
            <h2 className="mt-5 max-w-[760px] text-[clamp(30px,3.2vw,54px)] font-extrabold leading-[1.08] tracking-[-0.015em]">
              Dari riset, model data, sampai aplikasi web dan ponsel yang bisa dicoba.
            </h2>
          </div>
          <div className="min-[1001px]:justify-self-end min-[1001px]:text-right">
            <p className="max-w-[460px] text-[16px] leading-7 text-sheet/75 min-[1001px]:ml-auto">
              Punya masalah serupa di sekolah, kantor, atau usahamu? Ceritakan ke kami, kami bantu dari riset sampai aplikasi jadi.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 min-[1001px]:justify-end">
              <a href="https://scripta.web.id" className={buttonClass("sun", "lg")}>
                Hubungi SCRIPTA
              </a>
              <Link href="/demo" className={buttonClass("secondary", "lg", "!border-sheet/40 !bg-transparent !text-sheet hover:!bg-white/10")}>
                Coba demo
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,0.5fr))] gap-10 pt-10 max-[900px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-8">
          <div className="max-[900px]:col-span-full">
            <Link href="/" className="flex items-center gap-2.5">
              <JajaninMark size={34} />
              <span className="font-display text-[22px] font-extrabold">Jajanin</span>
            </Link>
            <p className="mt-3 max-w-[340px] text-[14px] leading-6 text-sheet/60">
              Pesan di jam pelajaran, ambil saat istirahat. Sekolah, booth, siswa, dan angka di halaman ini fiktif.
            </p>
          </div>
          {cols.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <p className="text-[13px] font-semibold text-sheet/45">{title}</p>
              <ul className="mt-3 space-y-2.5 text-[14.5px]">
                {links.map(([href, label]) => (
                  <li key={href}>
                    {href.startsWith("http") || href.startsWith("#") ? (
                      <a href={href} className="text-sheet/85 hover:text-sun">
                        {label}
                      </a>
                    ) : (
                      <Link href={href} className="text-sheet/85 hover:text-sun">
                        {label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <p className="mt-12 flex flex-wrap items-center justify-between gap-3 text-[13px] text-sheet/50">
          <span>Dibangun oleh SCRIPTA Team, Desember 2026. Nama sekolah, booth, dan siswa di layar adalah karangan; tidak ada pembayaran sungguhan.</span>
          <a href="https://scripta.web.id" className="flex items-center gap-2 hover:text-sheet">
            <ScriptaLogo size={22} /> Dibuat oleh SCRIPTA Team
          </a>
        </p>
      </Container>
    </footer>
  );
}
