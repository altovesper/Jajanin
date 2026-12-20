# Jajanin: fondasi produk

Posisi, persona, peran per permukaan, alur, bahasa, dan base design.

## 1. Posisi

**Yang kami tawarkan:** "Pesan di jam pelajaran, ambil saat istirahat." Antrean kantin hilang karena pesanan dibagi per slot istirahat dan dapur tahu berapa yang harus disiapkan.

**Yang bisa dilakukan:**
1. Pesan dari banyak booth sekaligus untuk Istirahat 1 atau 2, ambil sendiri atau diantar ke kelas.
2. Bayar dengan koin sekolah; setiap koin tercatat, ditahan sampai pesanan selesai.
3. Booth melihat beban per slot; driver siswa mengambil tugas antar dan mendapat komisi.

## 2. Persona

| Persona | Konteks | Tujuan | Ketakutan |
|---|---|---|---|
| **Nadia, 16, siswi kelas XI** | Ponsel Android kelas menengah, memesan diam-diam 5 menit sebelum bel | Makan tanpa antre, tahu pesanannya siap | Pesanan hilang, koin terpotong tapi makanan tidak ada |
| **Bu Sri, 48, penjaga booth Soto Ayam** | Tablet di meja kasir, tangan basah, sambil melayani | Tahu berapa porsi untuk tiap istirahat, tidak salah serah | Layar rumit, bunyi yang tidak jelas, rekap yang tidak cocok |
| **Raka, 17, driver siswa** | Ponsel, berjalan cepat antar gedung, 15 menit istirahat | Ambil tugas sebanyak mungkin, komisi jelas | Tersesat mencari kelas, pembeli tidak ada di tempat |

Pendukung: **Pak Dimas, admin sekolah** (laptop, memvalidasi isi ulang tiap pagi) dan **orang tua** (fase 2, ingin batas jajan dan riwayat).

## 3. Peran per permukaan

| Peran | Mobile | Web aplikasi | Catatan |
|---|---|---|---|
| Pembeli | **Utama** | Ada (PWA ringan) | Alur pesan inti di mobile |
| Driver | **Utama** | Tidak | Online/Offline, daftar tugas, kode serah |
| Booth | Tablet (layout lebar) | **Utama** (konsol booth) | Tampilan papan pesanan per slot |
| Admin sekolah | Tidak | **Utama** | Validasi isi ulang, persetujuan, laporan |
| Orang tua *(fase 2)* | **Utama** | Tidak | Saldo, riwayat, batas harian |
| Pengunjung | Tidak | Landing + **Mode Demo 3 Layar** | Halaman showcase |

## 4. Alur utama

**Pesan (pembeli, mobile):** Beranda (slot berikutnya dan sisa waktu pesan) → pilih booth → tambah menu → keranjang (dikelompokkan per booth, tampil "akan jadi 2 pesanan") → pilih slot dan cara terima (ambil / antar + titik antar) → bayar koin (geser untuk bayar) → layar status dengan garis waktu.

**Konsol booth (web/tablet):** papan tiga kolom Baru / Disiapkan / Siap, dikelompokkan per slot, bunyi dan getar saat pesanan baru, tombol besar satu ketuk untuk maju status, rekap porsi per menu untuk slot berikutnya.

**Driver (mobile):** sakelar Online → daftar tugas (booth, titik antar, komisi) → terima → ambil di booth → tiba → masukkan kode serah dari pembeli → komisi masuk.

**Isi ulang:** pilih nominal → QRIS contoh + kode referensi → "Saya sudah bayar" → Menunggu validasi → admin setujui/tolak → saldo bertambah, entri buku besar terlihat.

**Mode Demo 3 Layar (web):** tiga bingkai ponsel/tablet berdampingan; pesanan pembeli memicu bunyi di booth dan tugas di driver lewat `BroadcastChannel`; panel buku besar di bawah menunjukkan koin berpindah dari pembeli ke escrow lalu ke booth dan driver.

## 5. Peta layar

- **Mobile pembeli:** Beranda, Booth, Detail menu (sheet), Keranjang, Checkout, Status pesanan, Riwayat, Dompet (saldo + buku besar), Isi ulang, Profil.
- **Mobile driver:** Pendaftaran, Menunggu persetujuan, Tugas tersedia, Tugas aktif, Pendapatan.
- **Web booth:** Papan pesanan, Menu dan stok, Kapasitas slot, Rekap penjualan.
- **Web admin:** Isi ulang menunggu, Persetujuan driver dan booth, Titik antar dan slot, Laporan, Buku besar sekolah.
- **Web publik:** Landing, Mode Demo 3 Layar.

## 6. Bahasa

Sapaan **kamu**, nada ramah, singkat, sedikit jenaka di keadaan kosong ("Keranjangmu masih lapar.") tetapi lugas di uang dan status.

| Antarmuka | Kode | Catatan |
|---|---|---|
| Koin | `coins` | Selalu tulis "12 koin", bukan "12 K" |
| Pesanan | `order` | Bukan "order" di UI |
| Booth | `booth` | Sudah umum di sekolah |
| Slot istirahat | `break_slot` | "Istirahat 1", "Istirahat 2" |
| Titik antar | `delivery_point` | |
| Ambil sendiri / Diantar | `pickup` / `delivery` | |
| Koin ditahan | `hold` (escrow) | Jelaskan: "Koinmu ditahan sampai pesanan selesai" |
| Kode ambil, kode serah | `pickup_code`, `handover_code` | |
| Isi ulang | `topup` | |
| Menunggu validasi | `pending_review` | |

Label status: Dibayar, Diterima, Disiapkan, Siap diambil, Menunggu driver, Dibawa driver, Tiba, Selesai, Ditolak, Dibatalkan, Kedaluwarsa.

## 7. Base design

**Kepribadian:** riang dan lapar, tapi rapi. Gaya SCRIPTA dipakai paling keras di sini: garis tinta 2 px, bayangan offset, stiker.

| Token | Hex | Peran |
|---|---|---|
| `ink` | `#141F38` | Teks, garis, bayangan |
| `paper` | `#F6F0E4` | Latar (pola titik tipis) |
| `sheet` | `#FFFDF8` | Kartu |
| `chili` | `#E4572E` | Aksen utama: CTA, harga, booth makanan |
| `sun` | `#FFC000` | Sorotan, slot aktif, stiker |
| `sky` | `#1F8FB0` | Booth minuman |
| `leaf` / `brick` | `#2C9A55` / `#CF3B2B` | Berhasil / galat |
| `muted` | `#5B6579` | Teks pendukung |

Teks di atas `chili` memakai `ink` atau `sheet` sesuai uji kontras (cek AA saat membuat token).

- **Huruf:** Bricolage Grotesque (judul, harga besar), Hanken Grotesk (isi), IBM Plex Mono (kode ambil, buku besar).
- **Komponen khas:** kartu menu dengan foto persegi dan harga sebagai stiker miring; penghitung waktu "Pesan sebelum 09.45" di beranda; tiket pesanan bergaya struk dengan kode ambil besar; papan booth dengan kolom berwarna.
- **Foto makanan:** satu gaya untuk semua (atas, latar polos, cahaya sama). Lebih baik ilustrasi sederhana yang konsisten daripada foto campuran.
- **Gerak:** koin "terbang" ke escrow saat bayar (sekali, 300 ms), getar ringan di mobile saat status berubah, bunyi pendek di booth.
- **Mobile:** tab bawah Beranda, Pesanan, Dompet, Profil. Keranjang sebagai tombol mengambang di atas tab saat ada isi.

## 8. Teknologi yang dipamerkan

- Buku besar double-entry di Postgres (PGlite di browser) dengan pemicu keseimbangan.
- Mesin status pesanan sebagai fungsi murni dengan uji properti (koin selalu kembali utuh di cabang batal).
- Realtime: `BroadcastChannel` di web; opsional Hono + WebSocket untuk demo ponsel ke laptop.
- Mobile: Expo Router, haptik, notifikasi lokal untuk status pesanan.

## 9. Keputusan terbuka

Nama sekolah contoh; besar komisi driver (usulan: maks(2 koin, 10%)); apakah guru memakai koin yang sama; batas saldo dan isi ulang harian; apakah peran orang tua masuk versi pertama.
