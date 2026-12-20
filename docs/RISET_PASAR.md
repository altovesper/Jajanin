# Jajanin: riset pasar dan perbandingan fitur

Dicari 15 dan 20 Des 2026 lewat pencarian web. Melengkapi `VALIDASI.md`.

**Batasan jujur:** sumber lokal kebanyakan halaman toko aplikasi dan skripsi. Sumber global (Australia) lebih lengkap tetapi sebagian berupa panduan sekolah dan halaman pembanding milik pesaing, yang bisa bias. Belum ada aplikasi yang dicoba langsung.

## Ringkasan untuk portofolio

**Kalimat kartu portofolio:** Jajanin memindahkan antrean kantin sekolah ke ponsel: siswa memesan untuk jam istirahat, booth tahu berapa yang harus disiapkan, dan driver siswa mengantar ke kelas, dibayar dengan koin sekolah yang tercatat rapi.

### Masalah yang dihadapi
1. **Waktu istirahat habis untuk antre.** Studi di SMA Mandiri Balaraja mencatat antrean kantin yang tidak teratur saat istirahat membuat waktu istirahat tidak optimal, sampai sebagian siswa keluar sekolah untuk membeli makanan; penyebabnya jumlah siswa tidak seimbang dengan jumlah kantin ([UNMA](https://ejournal.unma.ac.id/index.php/infotech/article/download/13038/6054/55286)). Opini di Mojok menggambarkan istirahat 15 menit dengan antre sekitar 11 menit ([Mojok](https://mojok.co/terminal/menggugat-waktu-istirahat-sekolah-yang-hanya-15-menit-istirahat-macam-apa-itu/)), tetapi ini pengalaman pribadi, bukan data.
2. **Dapur tidak tahu permintaan.** Booth memasak berdasarkan tebakan, sehingga ada yang habis di menit pertama dan ada yang tersisa.
3. **Uang tunai lambat dan sulit dilacak**, baik bagi booth maupun sekolah.
4. **Orang tua tidak tahu anaknya jajan apa** dan berapa. Fitur ini menjadi inti di produk pembanding seperti Flexischools.

### Solusi kami
| Masalah | Solusi Jajanin |
|---|---|
| Antre saat istirahat | Pesan duluan untuk **slot istirahat**, ambil dengan kode atau diantar ke kelas |
| Dapur menebak | **Kapasitas per slot per booth** dan rekap porsi untuk slot berikutnya |
| Uang tunai | **Koin sekolah** dengan buku besar double-entry; koin ditahan sampai pesanan selesai |
| Pengantaran | **Driver siswa** dengan gerbang pendaftaran dan komisi koin |
| Orang tua buta informasi | Saldo, riwayat, batas jajan harian, blokir menu (fase 2) |

### Teknologi yang digunakan
- **Web:** Next.js 16, React 19.2, TypeScript, Tailwind CSS 4, `motion`.
- **Mobile:** Expo SDK 58, Expo Router, Reanimated, haptik, notifikasi lokal.
- **Data:** Postgres + Drizzle ORM, buku besar double-entry dengan pemicu keseimbangan; demo di PGlite.
- **Realtime:** BroadcastChannel untuk Mode Demo 3 Layar; opsional Hono + WebSocket untuk ponsel ke laptop.
- **Logika:** mesin status pesanan sebagai fungsi murni, uji properti dengan fast-check.

## 1. Pembanding

| Produk | Pasar | Yang terverifikasi | Sumber |
|---|---|---|---|
| InKanteen (+ Merchant) | Indonesia | Transaksi tanpa tunai di sekolah, akses orang tua, sistem tenant kantin, aplikasi merchant terpisah | [App Store](https://apps.apple.com/cy/app/inkanteen/id1584104156), [Merchant](https://apps.apple.com/app/1588289271) |
| Flexischools | Australia | Orang tua melihat apa yang dibeli anak, membatasi menu tertentu, **batas belanja harian**, isi ulang otomatis; anak bisa memesan dari akunnya sendiri; biaya 29 sen per pesanan | [Panduan CIS](https://www.cis.edu.sg/information-for-new-parents/canteen), [NSW Leichhardt](https://leichhardt-h.schools.nsw.gov.au/school-life/canteen), [Capterra](https://www.capterra.com/p/181536/Flexischools/) |
| Qkr! (Mastercard) | Australia | Pesan ulang pesanan sebelumnya, pesan duluan dan ambil di titik ambil, riwayat dan struk | [App Store](https://apps.apple.com/au/app/qkr/id589799471) |
| Spriggy Schools | Australia | Pemesanan kantin; mengklaim Qkr tidak punya peringatan alergi (klaim pesaing) | [Spriggy vs Qkr](https://www.spriggyschools.com.au/competitors/qkr/) |
| CanteenPOS | Internasional | Tanpa tunai, menu digital, self-checkout, pre-order dari aplikasi siswa, aplikasi orang tua dengan menu gizi | [App Store](https://apps.apple.com/ee/app/canteenpos/id1533635372) |
| Riset UMN, UMSIDA | Indonesia | Pre-order dan notifikasi dari tenant (Flutter); pantauan orang tua atas saldo dan riwayat | [UMN](https://kc.umn.ac.id/id/eprint/39256/2/BAB_I.pdf), [UMSIDA](https://archive.umsida.ac.id/index.php/archive/preprint/download/2390/16896/18814) |

## 2. Matriks fitur

| Fitur | Jajanin | InKanteen | Flexischools | Qkr! | Keputusan |
|---|---|---|---|---|---|
| Bayar tanpa tunai | Koin sekolah | Ya | Saldo kartu | Ya | Ada |
| Pesan duluan untuk jam istirahat | **Slot istirahat + kapasitas dapur** | Tidak ditemukan | Pesan untuk hari tertentu | Pesan duluan, titik ambil | **Pembeda**: kapasitas per slot per booth |
| Pesan ulang sekali ketuk | Ada | ? | ? | Ya | **Tiru** dari Qkr |
| Antar ke kelas oleh driver siswa | **Ada** | Tidak ditemukan | Tidak | Tidak | **Pembeda** |
| Buku besar koin tambah-saja, koin ditahan | **Ada** | ? | ? | ? | **Pembeda** (sisi rekayasa) |
| Isi ulang divalidasi admin | Ada (QRIS contoh) | ? | Isi ulang otomatis | Kartu | Ada; jalur produksi pakai QRIS dinamis |
| Aplikasi penjaga booth | Ada (tablet) | Ya | Dasbor kantin | Merchant | Setara |
| Pantauan orang tua: saldo, riwayat | **Ditambah** (fase 2) | Ya | Ya | ? | **Tiru**: celah yang ditemukan di validasi |
| Batas belanja harian dan blokir menu | **Ditambah** (fase 2) | ? | Ya | Tidak ditemukan | **Tiru** dari Flexischools |
| Penanda alergi pada menu | **Ditambah** | ? | Peringatan alergi (sumber sekunder) | Diklaim tidak ada | **Tiru**; murah dan bernilai |
| Biaya per pesanan | Tidak ada di mock | ? | 29 sen | Diklaim 29 sen | Tidak ditiru |

## 3. Kesimpulan untuk desain

1. **Cerita utama tetap tiga peran dalam satu alur** (Mode Demo 3 Layar). Tidak ada pembanding yang menampilkan driver siswa.
2. **Tambahkan peran Orang tua di mobile** sebagai fase 2: saldo anak, riwayat, batas harian, blokir menu. Ini fitur inti di pembanding terbesar (Flexischools), jadi tanpa ini Jajanin terlihat kurang matang.
3. **Alergen dan pesan ulang** murah dibuat dan langsung terasa profesional.
4. Jangan klaim lebih baik dari InKanteen atau Flexischools. Klaimnya: "alur tiga peran dengan slot istirahat".

## 4. Yang belum dicek

Mencoba InKanteen langsung; produk kantin lokal lain (sekolah swasta besar, pesantren); cara Flexischools menangani kapasitas dapur.
