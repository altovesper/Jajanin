// Demo catalog. Every school, person and booth here is fictional. The
// school name is a placeholder that can be changed in one place.

export const DEMO_SCHOOL = {
  name: "SMA Negeri 12 Nusantara",
  slug: "sma-contoh-nusantara",
  city: "Kota Contoh",
};

/** A second, smaller school, only there to prove isolation between schools. */
export const OTHER_SCHOOL = {
  name: "SMP Contoh Harapan",
  slug: "smp-contoh-harapan",
  city: "Kota Contoh",
};

export interface CatalogBooth {
  slug: string;
  name: string;
  kind: "food" | "drink";
  icon: string;
  tagline: string;
  location: string;
  keeper: [name: string, title: string];
  /** Kitchen capacity for Istirahat 1 and Istirahat 2. */
  capacity: [number, number];
  /** name | price | description | tags | allergens */
  menu: string[];
}

export const BOOTHS: CatalogBooth[] = [
  {
    slug: "nasi-goreng-kampung",
    name: "Nasi Goreng Kampung",
    kind: "food",
    icon: "flame",
    tagline: "Wajan besar, api besar",
    location: "Kantin A · 1",
    keeper: ["Pak Joko Susilo", "Pemilik booth"],
    capacity: [24, 30],
    menu: [
      "Nasi Goreng Kampung|12|Nasi goreng kecap, telur ceplok, kerupuk|best seller|telur",
      "Nasi Goreng Pedas|13|Sambal ulek, irisan cabai rawit|pedas|telur",
      "Nasi Goreng Teri|13|Teri medan goreng kering|ikan|telur,seafood",
      "Mie Goreng Jawa|11|Mie kuning, kol, sawi|",
      "Kwetiau Goreng|12|Kwetiau lebar, tauge, daun bawang||telur",
      "Telur Dadar Tambahan|3|Satu lembar dadar||telur",
      "Kerupuk Udang|2|Satu bungkus kecil||seafood",
    ],
  },
  {
    slug: "soto-ayam",
    name: "Soto Ayam Bu Sri",
    kind: "food",
    icon: "soup",
    tagline: "Kuah bening, koya gurih",
    location: "Kantin A · 2",
    keeper: ["Bu Sri Wahyuni", "Pemilik booth"],
    capacity: [20, 26],
    menu: [
      "Soto Ayam + Nasi|12|Suwiran ayam, soun, telur rebus, koya|best seller|telur",
      "Soto Ayam Tanpa Nasi|10|Satu mangkuk kuah penuh||telur",
      "Soto Babat|14|Babat lembut, kuah kuning|",
      "Sate Telur Puyuh|4|Tiga butir per tusuk||telur",
      "Perkedel Kentang|3|Satu buah|",
      "Kerupuk Kulit|2|Satu bungkus|",
    ],
  },
  {
    slug: "bakso-urat",
    name: "Bakso Urat Mas Agus",
    kind: "food",
    icon: "cooking-pot",
    tagline: "Urat kenyal, kuah kaldu sapi",
    location: "Kantin A · 3",
    keeper: ["Mas Agus Riyadi", "Pemilik booth"],
    capacity: [18, 28],
    menu: [
      "Bakso Urat|13|Dua bakso urat besar, mi, sawi|best seller|",
      "Bakso Halus|11|Lima bakso halus kecil|",
      "Bakso Mercon|14|Isi sambal rawit|pedas|",
      "Mi Ayam Bakso|14|Mi ayam dengan dua bakso halus||telur",
      "Bakso Goreng|5|Tiga butir, saus kacang||kacang",
      "Pangsit Rebus|4|Empat pangsit isi ayam||telur",
    ],
  },
  {
    slug: "mie-ayam-pangsit",
    name: "Mie Ayam Pangsit",
    kind: "food",
    icon: "utensils",
    tagline: "Mi buatan sendiri tiap pagi",
    location: "Kantin A · 4",
    keeper: ["Pak Hadi Purnomo", "Pemilik booth"],
    capacity: [22, 28],
    menu: [
      "Mie Ayam|11|Topping ayam kecap, sawi|best seller|telur",
      "Mie Ayam Pangsit Goreng|13|Tambah tiga pangsit goreng||telur",
      "Mie Ayam Ceker|13|Dua ceker empuk||telur",
      "Mie Ayam Pedas|12|Minyak cabai buatan sendiri|pedas|telur",
      "Pangsit Goreng|4|Lima lembar||telur",
      "Ceker Tambahan|4|Dua potong|",
    ],
  },
  {
    slug: "nasi-ayam-geprek",
    name: "Ayam Geprek Sambal Bawang",
    kind: "food",
    icon: "drumstick",
    tagline: "Pilih level pedasmu",
    location: "Kantin B · 1",
    keeper: ["Mbak Wulan Sari", "Pemilik booth"],
    capacity: [26, 32],
    menu: [
      "Geprek + Nasi Level 1|13|Ayam krispi, sambal bawang|best seller,pedas|telur",
      "Geprek + Nasi Level 3|13|Untuk yang berani|pedas|telur",
      "Geprek Keju|15|Lelehan keju di atas|pedas|telur,susu",
      "Ayam Krispi Tanpa Sambal|12|Ramah untuk yang tidak tahan pedas||telur",
      "Nasi Putih|3|Satu porsi|",
      "Tahu Tempe Goreng|4|Dua potong|",
    ],
  },
  {
    slug: "nasi-uduk-komplit",
    name: "Nasi Uduk Komplit",
    kind: "food",
    icon: "egg-fried",
    tagline: "Sarapan yang tertunda",
    location: "Kantin B · 2",
    keeper: ["Bu Ningsih Rahayu", "Pemilik booth"],
    capacity: [20, 22],
    menu: [
      "Nasi Uduk Komplit|12|Ayam goreng, telur balado, bihun, orek|best seller|telur",
      "Nasi Uduk Telur|9|Telur balado, orek tempe||telur",
      "Nasi Uduk Semur Jengkol|11|Untuk penggemarnya|",
      "Bihun Goreng|6|Satu porsi kecil|",
      "Orek Tempe|3|Manis gurih|",
      "Bakwan Sayur|2|Satu buah|",
    ],
  },
  {
    slug: "gado-gado",
    name: "Gado-Gado Bu Ratna",
    kind: "food",
    icon: "salad",
    tagline: "Bumbu kacang diulek di tempat",
    location: "Kantin B · 3",
    keeper: ["Bu Ratna Dewi", "Pemilik booth"],
    capacity: [16, 20],
    menu: [
      "Gado-Gado Lontong|11|Sayur rebus, tahu, tempe, telur, lontong|best seller|kacang,telur",
      "Gado-Gado Tanpa Lontong|9|Lebih ringan||kacang,telur",
      "Ketoprak|11|Bihun, tahu, tauge, bumbu kacang||kacang",
      "Karedok|10|Sayur mentah segar|pedas|kacang",
      "Lontong Sayur|10|Labu siam, kuah santan|",
      "Kerupuk Merah|1|Satu genggam|",
    ],
  },
  {
    slug: "siomay-batagor",
    name: "Siomay dan Batagor",
    kind: "food",
    icon: "fish",
    tagline: "Ikan tenggiri asli",
    location: "Kantin B · 4",
    keeper: ["Kang Ujang Suryana", "Pemilik booth"],
    capacity: [24, 30],
    menu: [
      "Siomay Komplit|10|Siomay, kentang, kol, telur, tahu|best seller|seafood,kacang,telur",
      "Batagor Kuah|10|Batagor dalam kuah kaldu|seafood",
      "Batagor Kering|9|Bumbu kacang, kecap, jeruk limau||seafood,kacang",
      "Siomay Campur Batagor|11|Separuh-separuh||seafood,kacang,telur",
      "Pare Isi|3|Satu potong|seafood",
      "Tahu Isi|3|Satu potong|seafood",
    ],
  },
  {
    slug: "roti-bakar",
    name: "Roti Bakar 88",
    kind: "food",
    icon: "sandwich",
    tagline: "Mentega, arang, dan sabar",
    location: "Kantin C · 1",
    keeper: ["Koh Andi Wijaya", "Pemilik booth"],
    capacity: [28, 30],
    menu: [
      "Roti Bakar Cokelat Keju|10|Meses dan keju parut|best seller|susu,telur",
      "Roti Bakar Srikaya|8|Selai srikaya pandan||telur,susu",
      "Roti Bakar Kacang|8|Selai kacang tebal||kacang,susu",
      "Roti Bakar Stroberi|8|Selai stroberi||susu",
      "Roti Bakar Telur Keju|11|Asin gurih||telur,susu",
      "Pisang Bakar Cokelat|9|Pisang kepok, saus cokelat||susu",
      "Roti Bakar Mini|5|Setengah porsi, cokelat||susu",
    ],
  },
  {
    slug: "gorengan-kentang",
    name: "Gorengan dan Kentang",
    kind: "food",
    icon: "cookie",
    tagline: "Selalu hangat dari wajan",
    location: "Kantin C · 2",
    keeper: ["Pak Slamet Riyanto", "Pemilik booth"],
    capacity: [30, 36],
    menu: [
      "Paket Gorengan Isi 4|6|Bakwan, tahu isi, tempe, pisang|best seller|",
      "Kentang Goreng|7|Saus sambal atau tomat|",
      "Kentang Goreng Keju|9|Bubuk keju||susu",
      "Cireng Isi Ayam|5|Tiga buah, saus rujak|pedas|",
      "Risol Mayo|4|Satu buah||telur,susu",
      "Tahu Bulat|3|Lima butir|",
      "Pisang Goreng|3|Dua potong|",
    ],
  },
  {
    slug: "nasi-kuning",
    name: "Nasi Kuning Mak Ijah",
    kind: "food",
    icon: "wheat",
    tagline: "Kuning kunyit, wangi serai",
    location: "Kantin C · 3",
    keeper: ["Mak Ijah Hasanah", "Pemilik booth"],
    capacity: [18, 20],
    menu: [
      "Nasi Kuning Komplit|12|Ayam suwir, telur, kering tempe, sambal|best seller|telur",
      "Nasi Kuning Telur|9|Telur dadar iris, kering tempe||telur",
      "Nasi Kuning Ikan Tongkol|11|Tongkol balado|pedas|seafood",
      "Nasi Kuning Mini|6|Porsi kecil untuk camilan||telur",
      "Kering Tempe|3|Manis pedas|pedas",
      "Sambal Tambahan|1|Satu wadah kecil|pedas",
    ],
  },
  {
    slug: "sate-taichan",
    name: "Sate Taichan Mini",
    kind: "food",
    icon: "beef",
    tagline: "Bakar sebentar, sambal banyak",
    location: "Kantin C · 4",
    keeper: ["Bang Rizal Fahmi", "Pemilik booth"],
    capacity: [16, 22],
    menu: [
      "Sate Taichan 10 Tusuk|13|Ayam bakar, sambal rawit, jeruk|best seller,pedas|",
      "Sate Taichan 5 Tusuk|7|Porsi camilan|pedas|",
      "Sate Taichan + Lontong|15|Sepuluh tusuk dan lontong|pedas|",
      "Sate Kulit|8|Kulit ayam krispi|pedas|",
      "Lontong|3|Satu potong|",
      "Sambal Ekstra|1|Untuk pencinta pedas|pedas",
    ],
  },
  {
    slug: "es-teh",
    name: "Es Teh dan Teh Panas",
    kind: "drink",
    icon: "cup-soda",
    tagline: "Teh tubruk, gula batu",
    location: "Pojok Minum · 1",
    keeper: ["Mbak Dewi Lestari", "Pemilik booth"],
    capacity: [40, 40],
    menu: [
      "Es Teh Manis|3|Gelas besar|best seller|",
      "Es Teh Tawar|2|Gelas besar|",
      "Teh Panas|3|Gelas sedang|",
      "Es Teh Lemon|5|Perasan lemon segar|",
      "Es Teh Leci|6|Dengan buah leci|",
      "Teh Susu|5|Teh dan susu kental manis||susu",
    ],
  },
  {
    slug: "jus-buah",
    name: "Jus Buah Segar",
    kind: "drink",
    icon: "citrus",
    tagline: "Diblender saat dipesan",
    location: "Pojok Minum · 2",
    keeper: ["Bu Yanti Marlina", "Pemilik booth"],
    capacity: [24, 30],
    menu: [
      "Jus Alpukat|9|Dengan cokelat kental|best seller|susu",
      "Jus Jeruk|7|Jeruk peras murni|",
      "Jus Mangga|8|Mangga harum manis|",
      "Jus Jambu|7|Jambu merah|",
      "Jus Sirsak|8|Asam segar|",
      "Jus Campur|9|Tiga buah pilihan booth|",
    ],
  },
  {
    slug: "kopi-susu",
    name: "Es Kopi Susu Sekolah",
    kind: "drink",
    icon: "coffee",
    tagline: "Untuk guru yang mengoreksi",
    location: "Pojok Minum · 3",
    keeper: ["Mas Bayu Saputra", "Barista"],
    capacity: [20, 26],
    menu: [
      "Es Kopi Susu Gula Aren|12|Espresso, susu segar, gula aren|best seller|susu",
      "Es Kopi Hitam|8|Tanpa gula|",
      "Kopi Susu Panas|10|Gelas kertas||susu",
      "Es Cokelat|10|Cokelat bubuk, susu||susu",
      "Es Matcha Susu|12|Matcha, susu segar||susu",
      "Es Kopi Susu Mini|7|Ukuran kecil||susu",
    ],
  },
  {
    slug: "susu-cokelat",
    name: "Susu dan Cokelat Dingin",
    kind: "drink",
    icon: "milk",
    tagline: "Dingin dari kulkas pagi",
    location: "Pojok Minum · 4",
    keeper: ["Bu Rina Kartika", "Pemilik booth"],
    capacity: [30, 34],
    menu: [
      "Susu Segar Dingin|6|250 ml|best seller|susu",
      "Susu Cokelat|7|250 ml||susu",
      "Susu Stroberi|7|250 ml||susu",
      "Yoghurt Minum|8|Rasa leci||susu",
      "Cokelat Panas|7|Gelas sedang||susu",
      "Susu Kedelai|5|Tanpa gula tambahan||kacang",
    ],
  },
  {
    slug: "es-buah",
    name: "Es Buah dan Air Mineral",
    kind: "drink",
    icon: "glass-water",
    tagline: "Segar untuk habis olahraga",
    location: "Pojok Minum · 5",
    keeper: ["Pak Wawan Hermawan", "Pemilik booth"],
    capacity: [30, 36],
    menu: [
      "Es Buah|8|Melon, semangka, nata de coco, susu|best seller|susu",
      "Es Campur|9|Cincau, kolang-kaling, alpukat||susu",
      "Es Kelapa Muda|8|Kelapa muda serut|",
      "Air Mineral 600 ml|3|Botol|",
      "Air Mineral Dingin 600 ml|4|Botol dari kulkas|",
      "Es Cincau Hijau|5|Santan dan gula merah|",
    ],
  },
];

export const BREAK_SLOTS = [
  { name: "Istirahat 1", startsAt: "09:45", endsAt: "10:05", orderCutoffMinutes: 15 },
  { name: "Istirahat 2", startsAt: "12:00", endsAt: "12:30", orderCutoffMinutes: 20 },
];

export const DELIVERY_POINTS: [name: string, zone: string][] = [
  ["Kelas X-1", "Gedung A · lantai 1"],
  ["Kelas X-2", "Gedung A · lantai 1"],
  ["Kelas X-3", "Gedung A · lantai 2"],
  ["Kelas XI IPA 1", "Gedung B · lantai 1"],
  ["Kelas XI IPA 2", "Gedung B · lantai 1"],
  ["Kelas XI IPS 1", "Gedung B · lantai 2"],
  ["Kelas XII IPA 1", "Gedung C · lantai 2"],
  ["Kelas XII IPS 1", "Gedung C · lantai 2"],
  ["Ruang Guru", "Gedung Utama · lantai 1"],
  ["Perpustakaan", "Gedung Utama · lantai 2"],
  ["Lab Komputer", "Gedung C · lantai 1"],
  ["Lapangan Basket", "Sisi timur"],
  ["Ruang OSIS", "Gedung A · lantai 2"],
  ["UKS", "Gedung Utama · lantai 1"],
];

export const CLASSES = ["X-1", "X-2", "X-3", "XI IPA 1", "XI IPA 2", "XI IPS 1", "XII IPA 1", "XII IPS 1"];

/** Fictional first and last names, combined deterministically. */
export const FIRST_NAMES = [
  "Nadia", "Raka", "Salsa", "Bima", "Alya", "Dimas", "Fajar", "Citra", "Gilang", "Intan", "Kevin", "Laras", "Rizky", "Tiara",
  "Yoga", "Zahra", "Aldi", "Bella", "Damar", "Eka", "Farhan", "Gita", "Hafiz", "Indah", "Jihan", "Kirana", "Lutfi", "Maya",
  "Naufal", "Putri", "Rafi", "Sekar", "Taufik", "Vina", "Wahyu", "Yasmin", "Arka", "Dinda", "Rendra", "Nabila",
];
export const LAST_NAMES = [
  "Putri", "Aditya", "Ramadhani", "Pratama", "Maharani", "Saputra", "Nugroho", "Lestari", "Wibowo", "Permata", "Kusuma", "Anggraini",
  "Hidayat", "Rahmawati", "Setiawan", "Fitriani", "Siregar", "Utami", "Gunawan", "Safitri",
];

export const TEACHERS: [name: string, title: string][] = [
  ["Bu Lina Marlina", "Guru Matematika"],
  ["Pak Teguh Santoso", "Guru BK"],
  ["Bu Ayu Paramitha", "Guru Bahasa Indonesia"],
];

export const ADMIN: [name: string, title: string] = ["Pak Dimas Prasetyo", "Admin sekolah · Tata Usaha"];
