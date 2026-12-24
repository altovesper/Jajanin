import { formatCoins, formatNumber, formatPercent } from "@jajanin/domain";
import { ArrowRight, Clock, Database, KeyRound, Landmark, MonitorSmartphone, ShieldCheck, Smartphone, Tablet } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { LedgerToy, SlotClock } from "@/components/landing/proof";
import { JajaninMark, ScriptaLogo, buttonClass, cx } from "@/components/ui";
import { loadLandingData } from "@/lib/landing-data";

export default function Landing() {
  const d = loadLandingData();
  return (
    <div className="overflow-x-clip">
      <Nav />
      <Hero />
      <Features d={d} />
      <Proof d={d} />
      <Surfaces />
      <HowItWorks d={d} />
      <Closing />
    </div>
  );
}

function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("mx-auto w-full max-w-[1200px] px-8 max-[640px]:px-5", className)}>{children}</div>;
}

function Nav() {
  return (
    <header className="sticky top-0 z-20 border-b-2 border-ink bg-paper/95 backdrop-blur-[2px]">
      <Container className="flex h-16 items-center justify-between gap-6">
        <Link href="/" className="flex items-center gap-2.5">
          <JajaninMark size={34} />
          <span className="font-display text-[23px] font-extrabold tracking-tight">Jajanin</span>
        </Link>
        <nav className="flex items-center gap-1 text-[14px] font-semibold max-[900px]:hidden" aria-label="Bagian halaman">
          {[
            ["#fitur", "Fitur"],
            ["#bukti", "Bukti"],
            ["#cara-kerja", "Cara kerja"],
            ["/app/panduan", "Panduan"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="rounded-sm px-3 py-2 hover:bg-paper-deep">
              {label}
            </a>
          ))}
        </nav>
        <Link href="/demo" className={buttonClass("primary", "md")}>
          Coba demo <ArrowRight size={16} aria-hidden />
        </Link>
      </Container>
    </header>
  );
}

function Hero() {
  return (
    <section className="border-b-2 border-ink">
      <Container className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] items-center gap-12 py-20 max-[1000px]:grid-cols-1 max-[1000px]:py-14">
        <div>
          <p className="eyebrow">Pesan-antar kantin sekolah</p>
          <h1 className="mt-4 text-[64px] font-extrabold leading-[1.02] tracking-[-0.02em] max-[640px]:text-[44px]">
            Pesan di jam pelajaran, ambil saat <span className="bg-sun px-1.5 [box-decoration-break:clone]">istirahat.</span>
          </h1>
          <p className="mt-6 max-w-[520px] text-[18px] leading-8 text-ink-soft">
            Istirahat cuma 20 menit, separuhnya habis mengantre di booth yang sama. Jajanin memindahkan antrean ke sebelum bel: pesan dari ponsel,
            bayar dengan koin sekolah, ambil di booth atau diantar teman ke kelas.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/demo" className={buttonClass("primary", "lg")}>
              <MonitorSmartphone size={18} aria-hidden /> Coba Mode Demo 3 Layar
            </Link>
            <Link href="/app/booth" className={buttonClass("secondary", "lg")}>
              Buka konsol booth
            </Link>
          </div>
          <p className="mt-4 text-[13.5px] text-muted">Berjalan langsung di browser. Tanpa daftar, tanpa unduh.</p>
        </div>

        <div className="relative pb-10 pl-6 max-[1000px]:pl-0">
          <figure className="overflow-hidden rounded-md border-2 border-ink bg-sheet shadow-hard-lg">
            <div className="flex h-7 items-center gap-1.5 border-b-2 border-ink bg-paper-deep px-3" aria-hidden>
              <span className="size-2.5 rounded-[2px] bg-chili" />
              <span className="size-2.5 rounded-[2px] bg-sun" />
              <span className="size-2.5 rounded-[2px] bg-leaf" />
            </div>
            <Image src="/shots/web-demo.png" alt="Mode Demo 3 Layar: ponsel pembeli, tablet booth, dan ponsel driver berdampingan" width={1440} height={900} priority className="h-auto w-full" />
          </figure>
          <Ticket />
        </div>
      </Container>
    </section>
  );
}

/** The order ticket from the buyer's phone, drawn at hero size. */
function Ticket() {
  return (
    <div className="absolute -bottom-2 -left-4 w-[250px] rotate-[-3deg] rounded-md border-2 border-ink bg-sheet p-4 shadow-hard max-[1000px]:left-2" aria-hidden>
      <p className="label-mono">Istirahat 1 · antar ke kelas</p>
      <p className="mt-1.5 font-display text-[17px] font-extrabold leading-5">Roti Bakar 88</p>
      <p className="text-[13px] text-muted">1× Roti Bakar Cokelat Keju</p>
      <div className="mt-3 flex items-end justify-between">
        <div>
          <p className="text-[11px] text-muted">Kode serah</p>
          <p className="font-mono text-[26px] font-medium leading-7 tracking-[0.2em]">5661</p>
        </div>
        <span className="sticker px-2 py-0.5 text-[17px]">16 koin</span>
      </div>
      <p className="mt-3 flex items-center gap-1.5 border-t-2 border-dashed border-ink/20 pt-2 text-[12px] font-semibold text-chili-deep">
        <Clock size={13} /> Pesan sebelum 09.30 · 18 menit lagi
      </p>
    </div>
  );
}

function SectionHead({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <div className="max-w-[720px]">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 text-[42px] font-extrabold leading-[1.1] max-[640px]:text-[32px]">{title}</h2>
      {body ? <p className="mt-4 text-[17px] leading-7 text-ink-soft">{body}</p> : null}
    </div>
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
    <section id="fitur" className="scroll-mt-20 border-b-2 border-ink py-24">
      <Container>
        <SectionHead eyebrow="Yang bisa dilakukan" title="Tiga hal yang membuat istirahat cukup lagi" />
        <div className="mt-16 space-y-24">
          {rows.map((r, i) => (
            <article key={r.n} className={cx("grid items-center gap-12 grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)] max-[1000px]:grid-cols-1", i % 2 === 1 && "min-[1001px]:[&>*:first-child]:order-2")}>
              <div>
                <p className="font-mono text-[14px] font-medium text-chili-deep">{r.n}</p>
                <h3 className="mt-2 text-[32px] font-extrabold leading-[1.15]">{r.title}</h3>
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
    <section id="bukti" className="scroll-mt-20 border-b-2 border-ink bg-sheet/70 py-24">
      <Container>
        <SectionHead
          eyebrow="Bukti"
          title="Aturannya bisa kamu coba di sini"
          body="Dua potongan di bawah memakai fungsi yang sama persis dengan aplikasi web dan ponsel, dari paket domain bersama."
        />
        <div className="mt-12 grid grid-cols-2 items-start gap-8 max-[1000px]:grid-cols-1">
          <SlotClock />
          <LedgerToy />
        </div>
        <div className="mt-16 grid grid-cols-4 border-y-2 border-ink max-[900px]:grid-cols-2">
          {stats.map((s, i) => (
            <div key={s.label} className={cx("px-6 py-7", i > 0 && "border-l-2 border-ink/15 max-[900px]:[&:nth-child(3)]:border-l-0")}>
              <p className="tabular font-display text-[40px] font-extrabold leading-none">{s.value}</p>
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
    <section id="permukaan" className="scroll-mt-20 border-b-2 border-ink py-24">
      <Container>
        <SectionHead
          eyebrow="Siapa memakai yang mana"
          title="Ponsel untuk yang bergerak, web untuk yang di konter"
          body="Pembeli dan driver ada di kelas, lorong, dan lapangan, jadi mereka memakai aplikasi ponsel. Penjaga booth bekerja di tablet dekat wajan, admin sekolah di laptop TU. Tangkapan di bawah diambil dari emulator Android dan browser, bukan mockup."
        />
        <div className="mt-12 grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] items-start gap-10 max-[1100px]:grid-cols-1">
          <div>
            <p className="label-mono flex items-center gap-2"><Smartphone size={15} aria-hidden /> Aplikasi ponsel · iOS dan Android</p>
            <div className="mt-5 grid grid-cols-3 gap-4">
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
            <p className="label-mono flex items-center gap-2"><Tablet size={15} aria-hidden /> Aplikasi web · tablet dan laptop</p>
            <figure className="mt-5 overflow-hidden rounded-md border-2 border-ink bg-sheet shadow-hard-lg">
              <Image src="/shots/web-board.png" alt="Papan pesanan booth di tablet" width={1440} height={900} className="h-auto w-full" />
            </figure>
            <dl className="mt-6 divide-y divide-ink/15 border-y-2 border-ink text-[15px]">
              {[
                ["Booth", "Papan pesanan berbunyi, tandai siap, atur menu, stok, dan kuota per slot."],
                ["Admin sekolah", "Validasi isi ulang koin, setujui driver baru, baca buku besar dan laporan."],
                ["Pembeli dan driver", "Semua lewat ponsel. Di web, alurnya bisa dicoba di Mode Demo 3 Layar."],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[140px_1fr] gap-4 py-3">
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
    <section id="cara-kerja" className="scroll-mt-20 border-b-2 border-ink py-24">
      <Container>
        <SectionHead
          eyebrow="Cara kerjanya"
          title="Satu aturan, dua permukaan"
          body="Yang bergerak memakai ponsel, yang bekerja di konter memakai web. Keduanya membaca aturan dari paket yang sama, jadi status, label, dan angka tidak pernah berbeda."
        />

        <div className="mt-12 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-8 max-[1000px]:grid-cols-1">
          <div className="card p-6">
            <p className="label-mono">Arsitektur</p>
            <div className="mt-5 grid grid-cols-2 gap-3 text-[14px]">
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
  return (
    <footer className="bg-ink text-sheet">
      <Container className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-10 py-20 max-[900px]:grid-cols-1">
        <div>
          <div className="flex items-center gap-4">
            <ScriptaLogo size={44} bare />
            <p className="label-mono !text-sun">Proyek SCRIPTA Team</p>
          </div>
          <h2 className="mt-6 max-w-[640px] text-[40px] font-extrabold leading-[1.1]">
            Dari riset, model data, sampai aplikasi web dan ponsel yang bisa dicoba.
          </h2>
          <p className="mt-4 max-w-[560px] text-[16px] leading-7 text-sheet/70">
            Jajanin dirancang dan dibangun oleh SCRIPTA Team. Punya masalah serupa di sekolah, kantor, atau usahamu? Ceritakan ke kami.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a href="https://scripta.web.id" className={buttonClass("sun", "lg")}>
            Hubungi SCRIPTA <ArrowRight size={17} aria-hidden />
          </a>
          <Link href="/app/panduan" className={buttonClass("secondary", "lg", "!bg-transparent !text-sheet !border-sheet/40")}>
            Baca panduan
          </Link>
        </div>
      </Container>
      <div className="border-t-2 border-sheet/15">
        <Container className="flex flex-wrap items-center justify-between gap-4 py-5 text-[13px] text-sheet/60">
          <span className="flex items-center gap-2.5">
            <JajaninMark size={24} /> Jajanin
          </span>
          <span className="flex items-center gap-2.5">
            <ScriptaLogo size={20} bare /> SCRIPTA Team ·{" "}
            <a href="https://scripta.web.id" className="hover:text-sheet">
              scripta.web.id
            </a>
          </span>
        </Container>
      </div>
    </footer>
  );
}
