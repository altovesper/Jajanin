# Validasi Jajanin terhadap produk sejenis

Dicari pada 15 Des 2026 lewat pencarian web. **Batasan jujur:** yang ketemu hanya satu aplikasi komersial (InKanteen) dan beberapa tugas akhir mahasiswa. Hasil "tidak ditemukan" berarti tidak muncul di pencarian ini, bukan berarti tidak ada. Sebagian sumber adalah halaman toko aplikasi yang bersifat promosi.

## Yang ditemukan

| Pembanding | Yang terverifikasi | Sumber |
|---|---|---|
| InKanteen (PT Kanovasi Inmaya Nusantara) | Transaksi tanpa uang tunai di sekolah; orang tua mengatur konsumsi dan uang saku anak; sistem tenant kantin; aplikasi merchant terpisah dengan produk dikelola manual | [App Store](https://apps.apple.com/cy/app/inkanteen/id1584104156), [Merchant](https://apps.apple.com/app/1588289271) |
| Tugas akhir: pemesanan kantin dengan pembayaran digital dan notifikasi | Pre-order, bayar digital, notifikasi pesanan (untuk kampus) | [UMN](https://kc.umn.ac.id/id/eprint/39256/2/BAB_I.pdf) |
| Tugas akhir: pembayaran kantin dan pemantauan orang tua | Tautan pembayaran kantin ke aplikasi pantauan orang tua, integrasi Midtrans | [UMSIDA](https://archive.umsida.ac.id/index.php/archive/preprint/download/2390/16896/18814) |

## Perbandingan fitur

| Fitur | Jajanin | Yang ditemukan di pembanding |
|---|---|---|
| Pembayaran tanpa tunai | Ada (koin sekolah) | Ada (InKanteen) |
| Isi ulang koin lewat QRIS divalidasi admin sekolah | Ada | Tidak ditemukan rinciannya |
| Peran driver (siswa atau petugas) dengan gerbang pendaftaran | Ada | Tidak ditemukan |
| Slot istirahat dengan kapasitas dapur | Ada | Tidak ditemukan |
| Buku besar koin tambah-saja dengan koin ditahan sampai pesanan selesai | Ada | Tidak ditemukan |
| Aplikasi untuk penjaga booth | Ada | Ada (InKanteen Merchant) |
| Pantauan orang tua | Belum | Ada (InKanteen, riset UMSIDA) |
| Payment gateway sungguhan | Tidak (mock) | Ada (riset UMSIDA memakai Midtrans) |

## Kesimpulan

- **Layak dipamerkan, tapi jangan diklaim "lebih baik dari InKanteen".** InKanteen adalah produk jadi yang berjalan di sekolah nyata. Jajanin mock dan belum teruji.
- **Pembeda yang masuk akal:** alur tiga peran dengan driver, slot istirahat, dan buku besar koin. Ketiganya tidak muncul di bahan yang ditemukan, tetapi keunikannya belum terbukti sampai ada pemeriksaan langsung ke aplikasi pembanding.
- **Celah yang kita punya:** tidak ada pantauan orang tua. Pertimbangkan menambah satu layar sederhana (batas jajan harian dan riwayat) karena itu tampak menjadi fitur inti di pembanding.

## Yang belum dicek

Pemeriksaan langsung InKanteen (unduh dan coba) dan produk kantin lain (misalnya yang dipakai sekolah swasta besar). Disarankan sebelum klaim apa pun dipakai di Instagram.
