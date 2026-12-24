# Identitas Jajanin

Buka `index.html` untuk lembar identitas lengkap.

## Gagasan

Tanda Jajanin adalah mangkuk cabai berisi nasi dengan tiga garis uap, di atas petak kuning matahari dengan bayangan tinta yang keras. Uap berarti hangat dan baru jadi: pesan di jam pelajaran, ambil saat istirahat. Kuning petak sama dengan kartu saldo koin dan tab aktif di aplikasi; bayangan keras sama dengan tombol dan kartu.

## Berkas

| Berkas | Pakai untuk |
|---|---|
| `jajanin-mark.svg` | Tanda di latar terang. Dipakai di web (`app/icon.svg`, `JajaninMark`) dan mobile (`JajaninMark` di `src/components/kit.tsx`) |
| `jajanin-mark-reverse.svg` | Tanda di latar tinta (bayangan krem) |
| `jajanin-mark-mono.svg` | Satu warna, di bawah 20 px atau cetak satu warna |
| `jajanin-lockup.svg`, `jajanin-lockup-reverse.svg` | Tanda dan wordmark (Bricolage Grotesque ExtraBold, sudah jadi garis) |
| `jajanin-app-icon.svg`, `.png` | Ikon aplikasi 1024 px penuh tepi; platform memotong sendiri |
| `jajanin-adaptive-foreground.svg` | Lapisan depan ikon adaptif Android (latar `#FFC000`) |

Aset aplikasi ada di `apps/mobile/assets/` (ikon, ikon adaptif, splash, favicon) dan `apps/web/app/icon.svg`.

## Konstruksi

Kisi 48 satuan. Petak 40 × 40 dengan sudut 6, garis tinta 3, bayangan bergeser 4 ke kanan bawah. Ruang kosong minimal 8 satuan di setiap sisi.

## Warna

Cabai `#E4572E`, matahari `#FFC000`, tinta `#141F38`, krem `#F6F0E4`. Pendukung: daun `#2C9A55` (siap), langit `#1F8FB0` (booth minuman), kertas `#FFFDF8` (kartu), bata `#CF3B2B` (galat).

## Jangan

- Memutar, memiringkan, atau mengganti bayangan keras dengan bayangan lembut.
- Memindahkan bayangan ke sisi lain.
- Mengganti kuning petak dengan warna lain.

## Dunia visual: lorong kantin menjelang bel

Semua layar web diambil dari satu tempat: lorong kantin sekolah sekitar pukul 09.30, sebelum bel istirahat.

- **Atap.** Pita kepala berwarna tinta dengan pola doodle makanan krem yang sangat tipis (`public/pattern-canopy.svg`), seperti kanopi booth.
- **Tirai bergerigi.** Tepi kanopi bergaris cabai dan krem (`public/valance.svg`) yang mengalir ke isi halaman. Dipakai sekali per layar, di bawah kepala.
- **Dinding ubin.** Latar isi `#E3ECE7` dengan nat putih tiap 36 px, warna tenang yang bukan krem bawaan dan bukan putih polos.
- **Deretan booth.** Dibangun dari data: foto sampul booth di jendela, slip pesanan dijepit di tali (satu slip per pesanan aktif), papan "Penuh" saat kuota habis, dan meteran beban di meja konter. Papan nama menggantung dari tirai di atasnya dan berayun sedikit saat disorot; booth yang dipilih memakai papan kuning matahari. Ujung deretan memudar, tidak terpotong.
- **Jam dinding sekolah.** Busur kuning dari sekarang sampai pemesanan ditutup, busur cabai sampai bel. Jam berdetak per detik dari waktu demo 09.12 dengan hitung mundur menit-detik. Dipakai di landing dan papan pesanan.
- **Slip pesanan.** Kartu pesanan berbentuk kertas pesanan dengan garis sobek titik-titik dan kode serah berhuruf papan nama (Bricolage Grotesque lebar 75).

Bayangan keras hanya untuk benda fisik (slip, papan nama, tombol). Panel data memakai bayangan lembut agar halaman padat tetap tenang.

## Ikon booth

Penanda booth memakai ikon [Lucide](https://lucide.dev) (lisensi ISC), set yang sama di web (`lucide-react`) dan mobile (`lucide-react-native`).

## Foto menu

Foto hidangan berasal dari [Unsplash](https://unsplash.com) dan dipakai di bawah [Unsplash License](https://unsplash.com/license). Setiap foto dipotong persegi 480 px (sampul booth 1080 × 640) dan disimpan sebagai WebP di `apps/web/public/menu` dan `apps/mobile/assets/menu` dengan nama yang sama. Satu foto dipakai untuk beberapa varian menu yang mirip; pemetaannya di `packages/db/src/seed/photos.ts`.

| Fotografer | Berkas |
|---|---|
| [Abhishek Hajare](https://unsplash.com/@abhishek_hajare) | jus-jeruk |
| [Alexander Schimmeck](https://unsplash.com/@alschim) | karedok |
| [Alimentos Fotogenicos](https://unsplash.com/@alimentosfotogenicos) | sambal |
| [amirgraphy](https://unsplash.com/@amirgraphy) | es-buah |
| [Ana Beatriz](https://unsplash.com/@dori382) | risol |
| [Angiola Harry](https://unsplash.com/@ang10ze) | pare-isi |
| [Bayu Syaits](https://unsplash.com/@bayusyaits) | ayam-geprek-2 |
| [Caramel](https://unsplash.com/@caramel_works) | kopi-susu-mini |
| [Charles Chen](https://unsplash.com/@color0911) | cireng |
| [charlesdeluvio](https://unsplash.com/@charlesdeluvio) | air-mineral |
| [Cheene Rubin](https://unsplash.com/@cheenerubin) | jus-alpukat |
| [Cindy Bartillon](https://unsplash.com/@cindybartillon) | kentang-goreng-2 |
| [Daniel Koo](https://unsplash.com/@dkoo88) | es-campur |
| [Didi Paul](https://unsplash.com/@didipaul) | soto-ayam |
| [dika Mahendra](https://unsplash.com/@dhykamahendra) | pisang-goreng |
| [Eiliv Aceron](https://unsplash.com/@shootdelicious) | susu-kedelai |
| [engin akyurt](https://unsplash.com/@enginakyurt) | yoghurt |
| [Fairuz Zaki](https://unsplash.com/@zakstrv) | bakwan, gorengan, tahu-isi |
| [Gaia&Co](https://unsplash.com/@gaiacoffee) | matcha |
| [Giancarlo Duarte](https://unsplash.com/@giancarloduarte) | cokelat-panas |
| [ikhsan baihaqi](https://unsplash.com/@his_and) | soto-babat |
| [Imad 786](https://unsplash.com/@imad8321) | jus-campur |
| [Inna Safa](https://unsplash.com/@innasafa) | gado-gado |
| [Iosi Pratama](https://unsplash.com/@iosipratama) | nasi-goreng |
| [Jack Wu](https://unsplash.com/@jackwu0722) | roti-bakar-2 |
| [Jennifer Pallian](https://unsplash.com/@foodess) | es-teh-buah |
| [Jorik Blom](https://unsplash.com/@jorik93) | kopi-susu |
| [Julia Zyablova](https://unsplash.com/@foyu) | jus-mangga |
| [K Azwan](https://unsplash.com/@kazwann) | sate |
| [Kevin kevin](https://unsplash.com/@0x00kevin) | ayam-geprek, ayam-krispi, nasi-uduk |
| [Khanh Nguyen](https://unsplash.com/@thejourneyofframes) | cincau |
| [Kim Leary](https://unsplash.com/@kimleary) | susu |
| [Lee Milo](https://unsplash.com/@miloleetw) | tahu-bulat |
| [Luke Oslizlo](https://unsplash.com/@lukaszmtw) | teh-panas |
| [Mae Mu](https://unsplash.com/@picoftasty) | es-teh |
| [Malcolm Choong](https://unsplash.com/@malcolm_choong) | nasi-kuning-3 |
| [Marcus Loke](https://unsplash.com/@marcusloke) | roti-bakar |
| [Markus Winkler](https://unsplash.com/@markuswinkler) | orek-tempe, teh-susu |
| [Martin Widenka](https://unsplash.com/@widenka) | kopi-panas |
| [Matt Hoffman](https://unsplash.com/@__matthoffman__) | es-teh-tawar |
| [Mohammad Fahim](https://unsplash.com/@dischef) | nasi-kuning |
| [Mufid Majnun](https://unsplash.com/@mufidpwt) | mie-ayam, nasi-uduk-2 |
| [Muhammad Arifin Nursalim](https://unsplash.com/@mans130192) | bakso, bakso-mercon, siomay |
| [Muhammad Fawdy](https://unsplash.com/@ffawdyy_) | lontong-sayur |
| [ozan reds](https://unsplash.com/@akin_08) | tempe-goreng |
| [Pixzolo Photography](https://unsplash.com/@pixzolo) | kentang-goreng |
| [R Eris](https://unsplash.com/@eprayatama) | kwetiau, mie-ayam-2, mie-goreng, nasi-goreng-2, sate-2 |
| [Rachel McDermott](https://unsplash.com/@mrsrachelmcdermott) | susu-cokelat |
| [Rengga Saputra](https://unsplash.com/@rengga_ors1) | nasi-kuning-2 |
| [Ridwan Abdurrohman](https://unsplash.com/@abdurrohman27) | batagor |
| [Robson Melo](https://unsplash.com/@bobmelo) | bihun-goreng |
| [Samuel Agyeman-Duah](https://unsplash.com/@don_rex) | telur-dadar |
| [Sebastian Coman](https://unsplash.com/@sebastiancoman) | susu-stroberi |
| [Subagus Indra](https://unsplash.com/@subagusindra) | pisang-bakar |
| [Syauqy Ayyash](https://unsplash.com/@syauqyayyash) | sate-kulit |
| [Tabita Princesia](https://unsplash.com/@tabitaprincesia) | jus-jambu |
| [tabitha turner](https://unsplash.com/@tabithaturnervisuals) | kopi-susu-aren |
| [Theo Crazzolara](https://unsplash.com/@theocrazzolara) | es-cokelat |
| [Tonia Kraakman](https://unsplash.com/@tototosia) | roti-bakar-cokelat |
| [Vinn Koonyosying](https://unsplash.com/@mggbox) | nasi-putih |
| [Wade Austin Ellis](https://unsplash.com/@wadeaustinellis) | kopi-hitam |
| [Yoseph Syahriel](https://unsplash.com/@yosephsyahriel) | bakso-2 |
| [Yulia Khlebnikova](https://unsplash.com/@khlebnikovayulia) | es-kelapa |
| [Zayed Ahmed Zadu](https://unsplash.com/@zayed_ahmed_zadu) | pangsit-goreng |
