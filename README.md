<div align="center">

<img src="docs/brand/jajanin-app-icon.png" alt="Logo Jajanin" width="88" />

# Jajanin

**Pesan di jam pelajaran, ambil saat istirahat.**

Aplikasi pesan-antar kantin sekolah untuk web dan mobile.<br />
Proyek [SCRIPTA Team](https://scripta.web.id). Coba langsung di **[jajanin.scripta.web.id](https://jajanin.scripta.web.id)**.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Postgres](https://img.shields.io/badge/Postgres-RLS-336791?logo=postgresql&logoColor=white)
![Lisensi](https://img.shields.io/badge/lisensi-MIT-e4572e)

</div>

![Jajanin di web dan di ponsel](docs/readme/hero.jpg)

| | |
|---|---|
| **Masalah** | Istirahat sekolah cuma 20 menit, separuhnya habis mengantre di booth yang sama. Dapur tidak tahu berapa porsi yang harus disiapkan. |
| **Untuk siapa** | Siswa yang jajan, penjaga booth kantin, siswa yang mau jadi driver antar, dan admin sekolah. |
| **Yang kami bawakan** | Pesanan per slot istirahat dengan kuota dapur, dibayar koin sekolah yang tercatat di buku besar, diantar teman ke kelas. |
| **Teknologi** | Next.js 16, Expo SDK 58, Postgres dengan Row-Level Security, PGlite, Drizzle, Vitest. |

## Masalah yang dihadapi

1. **Antrean memakan istirahat.** Semua siswa keluar kelas di menit yang sama dan menumpuk di booth favorit. Yang di belakang sering kehabisan waktu.
2. **Dapur menebak.** Penjaga booth tidak tahu berapa porsi untuk Istirahat 1 dan berapa untuk Istirahat 2, jadi kadang kurang, kadang sisa.
3. **Uang tunai lambat dan rawan.** Kembalian, uang hilang, dan rekap harian yang tidak cocok.
4. **Pesan lewat chat tidak tercatat.** Titip ke teman atau pesan lewat WhatsApp tidak punya status; pembeli tidak tahu pesanannya sudah dibuat atau belum.
5. **Siswa yang mau membantu tidak punya jalur.** Tidak ada cara yang jelas dan adil untuk mengantar makanan teman dan mendapat imbalan.

## Untuk siapa

| Persona | Konteks | Memakai |
|---|---|---|
| **Nadia, siswi kelas XI** | Memesan dari ponsel lima menit sebelum bel, takut koin terpotong tapi makanan tidak ada | Mobile |
| **Raka, driver siswa** | Berjalan cepat antar gedung, ingin ambil tugas sebanyak mungkin dengan ongkir yang jelas | Mobile |
| **Bu Sri, penjaga booth** | Tablet di meja kasir, tangan basah, sambil melayani | Web (tablet) |
| **Pak Dimas, admin sekolah** | Laptop di ruang TU, memvalidasi isi ulang koin tiap pagi | Web |

## Yang kami bawakan

| Masalah | Jawaban di Jajanin |
|---|---|
| Antrean memakan istirahat | **Slot istirahat**: pesan untuk Istirahat 1 atau 2, pemesanan ditutup 15 sampai 20 menit sebelum bel |
| Dapur menebak | **Kuota per booth per slot**; saat penuh, pembeli diarahkan ke slot lain sebelum membayar |
| Uang tunai | **Dompet koin sekolah**: isi ulang lewat QRIS, divalidasi admin |
| Tidak tercatat | **Buku besar dua sisi**: koin ditahan saat bayar, cair ke booth dan driver saat selesai, kembali utuh saat batal atau ditolak |
| Status tidak jelas | **Mesin status** yang sama di web dan ponsel: Dibayar, Diterima, Disiapkan, Siap, Menunggu driver, Diantar, Tiba, Selesai |
| Tidak ada jalur driver | **Pendaftaran driver** dengan persetujuan admin, tugas antar, dan **kode serah empat angka** yang hanya dimiliki pembeli |

## Dua aplikasi, satu buku koin

Yang bergerak memakai ponsel, yang bekerja di konter memakai web. Keduanya memakai istilah, status, warna, dan logika yang sama dari `packages/domain`, dan foto menu yang sama.

### Web: booth dan admin

<table>
  <tr>
    <td width="50%"><img src="docs/readme/web-landing.jpg" alt="Landing Jajanin" /></td>
    <td width="50%"><img src="docs/readme/web-demo.jpg" alt="Mode Demo 3 Layar" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Landing: jam dinding sekolah dan lorong kantin dari data contoh</sub></td>
    <td align="center"><sub>Mode Demo 3 Layar: pembeli, booth, dan driver sekaligus</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/readme/web-papan.jpg" alt="Papan pesanan booth" /></td>
    <td width="50%"><img src="docs/readme/web-buku-besar.jpg" alt="Buku besar koin" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Papan pesanan booth: slip pesanan dan deretan booth</sub></td>
    <td align="center"><sub>Buku besar koin di konsol admin</sub></td>
  </tr>
</table>

Konsol web juga rapi di ponsel: tab bawah untuk layar yang sering dipakai, daftar kartu untuk tabel, dan satu kolom papan pada satu waktu.

<table>
  <tr>
    <td width="25%"><img src="docs/readme/web-ponsel-landing.jpg" alt="Landing di ponsel" /></td>
    <td width="25%"><img src="docs/readme/web-ponsel-papan.jpg" alt="Papan pesanan di ponsel" /></td>
    <td width="25%"><img src="docs/readme/web-ponsel-isi-ulang.jpg" alt="Isi ulang koin di ponsel" /></td>
    <td width="25%"><img src="docs/readme/web-ponsel-demo.jpg" alt="Mode Demo di ponsel" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Landing</sub></td>
    <td align="center"><sub>Papan pesanan</sub></td>
    <td align="center"><sub>Validasi isi ulang</sub></td>
    <td align="center"><sub>Mode Demo, satu layar per orang</sub></td>
  </tr>
</table>

### Mobile: pembeli dan driver

<table>
  <tr>
    <td width="25%"><img src="docs/readme/mobile-beranda.png" alt="Beranda pembeli" /></td>
    <td width="25%"><img src="docs/readme/mobile-booth.png" alt="Menu booth" /></td>
    <td width="25%"><img src="docs/readme/mobile-pesanan.png" alt="Status pesanan" /></td>
    <td width="25%"><img src="docs/readme/mobile-tugas.png" alt="Tugas driver" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Beranda pembeli</sub></td>
    <td align="center"><sub>Menu dan kuota slot</sub></td>
    <td align="center"><sub>Status pesanan per langkah</sub></td>
    <td align="center"><sub>Tugas driver dan kode serah</sub></td>
  </tr>
</table>

Web menyimpan data di Postgres yang berjalan langsung di browser (PGlite, disimpan di IndexedDB), sedangkan aplikasi mobile menyimpan datanya di perangkat. Keduanya memakai skema, seed, dan logika yang sama, dan dirancang untuk menulis ke satu Postgres dengan Row-Level Security.

## Fitur

**Web**
- Mode Demo 3 Layar: satu pesanan diikuti dari ponsel pembeli, tablet booth, dan ponsel driver, masing-masing dengan sesi dan hak aksesnya sendiri.
- Konsol booth: papan pesanan berbunyi saat ada pesanan baru, menu dan stok, kuota per slot, rekap penjualan.
- Admin sekolah: validasi isi ulang, persetujuan driver baru, buku besar, dan laporan.
- Panduan di dalam aplikasi dan pintasan papan ketik (`/` untuk cari, `G` lalu huruf menu).

**Mobile**
- Pembeli: booth dengan foto menu, keranjang lintas booth yang dipecah per booth, pilih slot, ambil sendiri atau antar ke kelas, geser untuk bayar, status dan kode serah.
- Dompet: saldo, koin yang sedang ditahan, isi ulang dengan kode referensi, buku besar.
- Driver: Siap antar atau Istirahat, ambil tugas, sudah diambil, sudah tiba, serahkan dengan kode empat angka, riwayat ongkir.
- Pendaftaran driver dari ponsel; ganti peran dan akun demo.

**Tahap berikutnya:** sinkron langsung antara ponsel dan web, notifikasi push, akun orang tua dengan batas jajan harian, dan QRIS dinamis lewat penyedia pembayaran.

## Teknologi

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Monorepo | pnpm workspaces, Turborepo | Web, mobile, dan logika bersama dalam satu repo |
| Web | Next.js 16, React 19, Tailwind CSS 4 | Konsol booth dan admin yang padat, landing yang cepat |
| Mobile | Expo SDK 58, Expo Router, Uniwind, Reanimated, Gesture Handler | Satu kode untuk Android dan iOS, token desain yang sama dengan web |
| Data | Postgres, Drizzle ORM, Row-Level Security, pemicu mesin status | Akses dan aturan uang dijaga basis data, bukan hanya kode aplikasi |
| Data di browser | PGlite (Postgres di WebAssembly) | Skema produksi berjalan di browser, tanpa server |
| Logika | `packages/domain`: zod, fungsi murni | Slot, mesin status, posting buku besar, dan label dipakai web dan mobile |
| Uji | Vitest, fast-check | Klaim buku besar dan mesin status bisa diperiksa |
| Ikon dan foto | Lucide; foto menu dari Unsplash | Satu set ikon dan satu set foto di kedua permukaan |

## Menjalankan

Butuh Node 24 dan pnpm 11.

```bash
pnpm install
pnpm test
pnpm typecheck

pnpm --filter @jajanin/web dev        # http://localhost:3200
pnpm --filter @jajanin/mobile dev     # Expo Go atau emulator
pnpm --filter @jajanin/mobile web     # http://localhost:8082
```

## Struktur

```
apps/web          Next.js 16: landing, Mode Demo 3 Layar, konsol booth dan admin
apps/mobile       Expo SDK 58: aplikasi pembeli dan driver
packages/domain   slot, mesin status, buku besar, format, label (+ uji Vitest)
packages/db       skema Drizzle, migrasi dan RLS, seed, foto menu, basis data memori
docs/             riset, ERD, fondasi, validasi, brand, showcase
```

| Dokumen | Isi |
|---|---|
| [docs/RISET_PASAR.md](docs/RISET_PASAR.md) | Masalah, pembanding lokal dan global, matriks fitur |
| [docs/ERD.md](docs/ERD.md) | Model data dan aturan integritas |
| [docs/FONDASI.md](docs/FONDASI.md) | Persona, alur, bahasa, dan base design |
| [docs/VALIDASI.md](docs/VALIDASI.md) | Validasi awal terhadap produk sejenis |
| [docs/brand/](docs/brand/README.md) | Logo, ikon aplikasi, warna, dunia visual, sumber foto menu |
| [docs/showcase/](docs/showcase/README.md) | Tangkapan layar asli web dan mobile |

## Dibuat oleh

<a href="https://scripta.web.id"><img src="apps/web/public/scripta-logo.png" alt="SCRIPTA Team" width="44" align="left" /></a>

Jajanin adalah proyek **SCRIPTA Team**: riset, model data, desain, sampai aplikasi web dan mobile. Punya sekolah atau ide aplikasi yang mirip?<br />
[scripta.web.id](https://scripta.web.id) · works.scripta@gmail.com

## Lisensi

[MIT](LICENSE). Foto menu dari [Unsplash](https://unsplash.com) di bawah Unsplash License; daftar fotografer di [docs/brand/README.md](docs/brand/README.md).
