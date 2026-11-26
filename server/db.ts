import fs from 'fs';
import path from 'path';
import type {
  Book,
  LibraryNotification,
  LibraryStats,
  LibraryUser,
  Loan,
} from '../src/types.ts';
import { ensureSeedPdfExists, type SeedPdfSpec } from './pdfGenerator.ts';

export interface LibraryDatabase {
  users: LibraryUser[];
  books: Book[];
  loans: Loan[];
  notifications: LibraryNotification[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'library.json');

const SEED_SPECS: Array<{
  book: Omit<Book, 'pages' | 'fileSizeBytes'>;
  pdfSpec: SeedPdfSpec;
}> = [
  {
    book: {
      id: 'book-arsitektur-nusantara',
      title: 'Tektonika Kayu & Ruang Tropis Nusantara',
      author: 'Dr. Hendra Kusumawardhana',
      category: 'Arsitektur',
      year: 2024,
      isbn: '978-602-441-210-4',
      coverUrl: '/src/assets/images/cover_arsitektur_nusantara_1795675267700.jpg',
      accentColor: '#1E3A8A',
      description:
        'Kajian mendalam mengenai sistem sambungan kayu tradisional, respons iklim tropis lembap, serta evolusi pendopo dan rumah panggung di kepulauan Indonesia.',
      pdfFilename: 'tektonika-kayu-nusantara.pdf',
      totalCopies: 4,
      availableCopies: 3,
      createdAt: '2026-01-15T08:00:00.000Z',
    },
    pdfSpec: {
      filename: 'tektonika-kayu-nusantara.pdf',
      title: 'Tektonika Kayu & Ruang Tropis Nusantara',
      author: 'Dr. Hendra Kusumawardhana',
      category: 'Arsitektur',
      year: 2024,
      isbn: '978-602-441-210-4',
      chapters: [
        {
          heading: 'Pendahuluan: Iklim dan Materialitas Kepulauan',
          paragraphs: [
            'Arsitektur vernakular di wilayah tropis lembap lahir dari dialog panjang antara manusia, curah hujan tinggi, radiasi matahari, dan ketersediaan hutan kayu keras. Alih-alih menutup diri dari alam, bangunan tradisional justru membuka ruang bagi pergerakan udara silang.',
            'Struktur panggung bukan sekadar tradisi simbolik, melainkan rekayasa ekologis untuk menjaga kelembapan lantai tetap rendah sekaligus mengalirkan udara sejuk dari kolong ke seluruh ruang tinggal.',
            'Dalam monograf ini, kita menelusuri prinsip tektonika sambungan pasak dan purus yang memungkinkan bangunan lentur menghadapi getaran gempa bumi tanpa mengandalkan paku logam.',
          ],
        },
        {
          heading: 'Geometri Atap dan Pembayangan Pasif',
          paragraphs: [
            'Kemiringan atap yang curam pada rumah adat Nusantara memiliki dua fungsi utama: mempercepat aliran air hujan tropis dan menciptakan ruang rongga udara sebagai penyangga panas sebelum mencapai area hunian di bawahnya.',
            'Overstek lebar melindungi dinding anyaman bambu serta papan kayu dari tampias air hujan dan paparan sinar ultraviolet langsung, memperpanjang usia material organik hingga puluhan tahun.',
          ],
        },
        {
          heading: 'Sistem Sambungan Purus dan Pasak',
          paragraphs: [
            'Kelebihan utama sambungan kayu tradisional adalah sifatnya yang dapat dibongkar pasang dan beradaptasi terhadap pergeseran tanah. Setiap pertemuan balok dan kolom dikunci menggunakan pasak kayu keras yang bekerja dengan prinsip gesekan.',
            'Saat gaya lateral bekerja akibat gempa, energi getaran diserap melalui pergeseran mikro pada sambungan sehingga struktur tidak patah secara getas.',
          ],
        },
        {
          heading: 'Pelajaran untuk Arsitektur Kontemporer',
          paragraphs: [
            'Integrasi prinsip pasif tradisional ke dalam bangunan publik modern mampu menekan kebutuhan pendingin mekanis secara signifikan. Ventilasi cerobong termal dan kisi-kisi kayu tetap relevan untuk perpustakaan, sekolah, dan ruang kerja masa kini.',
          ],
        },
      ],
    },
  },
  {
    book: {
      id: 'book-filsafat-ilmu',
      title: 'Astrolab Nalar: Sejarah Epistemologi Modern',
      author: 'Prof. Ratih Puspitasari',
      category: 'Filsafat & Sains',
      year: 2023,
      isbn: '978-602-441-189-3',
      coverUrl: '/src/assets/images/cover_filsafat_ilmu_1795675269261.jpg',
      accentColor: '#1E3A8A',
      description:
        'Menelusuri pergeseran paradigma ilmiah dari astronomi klasik hingga metode eksperimental kontemporer serta etika pengetahuan di era komputasi.',
      pdfFilename: 'astrolab-nalar-epistemologi.pdf',
      totalCopies: 3,
      availableCopies: 2,
      createdAt: '2026-02-04T09:30:00.000Z',
    },
    pdfSpec: {
      filename: 'astrolab-nalar-epistemologi.pdf',
      title: 'Astrolab Nalar: Sejarah Epistemologi Modern',
      author: 'Prof. Ratih Puspitasari',
      category: 'Filsafat & Sains',
      year: 2023,
      isbn: '978-602-441-189-3',
      chapters: [
        {
          heading: 'Dari Pengamatan Langit ke Metode Ilmiah',
          paragraphs: [
            'Instrumen astrolab pada abad pertengahan bukan sekadar alat ukur posisi bintang, melainkan jembatan antara matematika abstrak dan pengamatan empiris manusia terhadap semesta.',
            'Setiap terobosan epistemologis selalu dimulai ketika alat ukur baru menantang konsensus lama, memaksa para pemikir menyusun ulang kerangka pembuktian dan falsifikasi.',
          ],
        },
        {
          heading: 'Struktur Revolusi Pengetahuan',
          paragraphs: [
            'Ilmu pengetahuan tidak berkembang secara linear murni. Ada masa krisis ketika anomali menumpuk dan menuntut kerangka konseptual yang benar-benar segar.',
            'Dalam diskusi akademik modern, keterbukaan terhadap koreksi dan reproduktibilitas data menjadi pilar utama integritas penelitian ilmiah.',
          ],
        },
        {
          heading: 'Etika Pengetahuan di Era Otomasi',
          paragraphs: [
            'Ketika algoritma ikut memproses hipotesis dan menyaring literatur, tanggung jawab moral tetap berada di tangan komunitas peneliti. Transparansi sumber dan penalaran kritis tidak dapat digantikan oleh kecepatan komputasi semata.',
          ],
        },
      ],
    },
  },
  {
    book: {
      id: 'book-sastra-senja',
      title: 'Catatan Pelayaran di Teluk Senja',
      author: 'Nadia Larasati',
      category: 'Sastra',
      year: 2025,
      isbn: '978-623-118-042-1',
      coverUrl: '/src/assets/images/cover_sastra_senja_1795675269023.jpg',
      accentColor: '#14532D',
      description:
        'Kumpulan prosa liris tentang memori maritim, mercusuar tua di gugusan pulau timur, dan percakapan sunyi para pelaut yang pulang menjelang musim barat.',
      pdfFilename: 'catatan-pelayaran-teluk-senja.pdf',
      totalCopies: 5,
      availableCopies: 4,
      createdAt: '2026-03-11T10:15:00.000Z',
    },
    pdfSpec: {
      filename: 'catatan-pelayaran-teluk-senja.pdf',
      title: 'Catatan Pelayaran di Teluk Senja',
      author: 'Nadia Larasati',
      category: 'Sastra',
      year: 2025,
      isbn: '978-623-118-042-1',
      chapters: [
        {
          heading: 'Bab I: Dermaga Kayu dan Peta Angin',
          paragraphs: [
            'Pada penghujung Oktober, air teluk berubah warna menjadi kelabu perak sebelum matahari tenggelam di balik gugusan karang. Di ujung dermaga, perahu kayu itu masih tertambat dengan tali rami yang mulai memutih oleh garam.',
            'Setiap pelaut tua di kampung pesisir membaca perubahan musim bukan dari kalender dinding, melainkan dari arah terbang burung laut dan bau angin selatan yang membawa uap hujan pertama.',
          ],
        },
        {
          heading: 'Bab II: Surat dari Penjaga Mercusuar',
          paragraphs: [
            'Menara putih di tanjung karang itu menyimpan buku catatan harian sejak tahun 1958. Lembar-lembarnya penuh tulisan tangan rapi mengenai jam nyala lampu, kapal dagang yang melintas, serta badai singkat yang memutus telegraf.',
            'Di ruang baca kecil di lantai dasar menara, cahaya sore selalu jatuh miring menyentuh rak buku berdebu yang ditinggalkan para penjaga sebelumnya.',
          ],
        },
        {
          heading: 'Bab III: Pulang Sebelum Gelombang Tinggi',
          paragraphs: [
            'Ada ketenangan tersendiri saat dayung diangkat dan perahu meluncur pelan memasuki muara sungai. Di tepian, lampu-lampu beranda mulai menyala satu per satu seperti penanda bahwa perjalanan panjang selalu menemukan rumahnya.',
          ],
        },
      ],
    },
  },
  {
    book: {
      id: 'book-algoritma-data',
      title: 'Struktur Graf & Sistem Terdistribusi Praktis',
      author: 'Bagas Prakoso, M.Kom.',
      category: 'Teknologi',
      year: 2025,
      isbn: '978-623-702-991-7',
      coverUrl: '/src/assets/images/cover_algoritma_data_1795675269476.jpg',
      accentColor: '#14532D',
      description:
        'Panduan komprehensif merancang indeks pencarian, pemrosesan graf skala besar, konsensus replika, dan arsitektur penyimpanan tahan gangguan.',
      pdfFilename: 'struktur-graf-sistem-terdistribusi.pdf',
      totalCopies: 3,
      availableCopies: 3,
      createdAt: '2026-04-20T11:00:00.000Z',
    },
    pdfSpec: {
      filename: 'struktur-graf-sistem-terdistribusi.pdf',
      title: 'Struktur Graf & Sistem Terdistribusi Praktis',
      author: 'Bagas Prakoso, M.Kom.',
      category: 'Teknologi',
      year: 2025,
      isbn: '978-623-702-991-7',
      chapters: [
        {
          heading: 'Pemodelan Relasi dalam Graf Berarah',
          paragraphs: [
            'Berbagai persoalan komputasi modern mulai dari perutean jaringan hingga rekomendasi katalog perpustakaan dapat dimodelkan secara ringkas sebagai simpul dan sisi berarah berbobot.',
            'Pemilihan representasi memori antara adjacency list dan matriks keterhubungan sangat menentukan kompleksitas ruang serta kecepatan penelusuran lintas tingkat.',
          ],
        },
        {
          heading: 'Partisi Data dan Konsistensi Replika',
          paragraphs: [
            'Ketika volume transaksi melampaui kapasitas satu mesin, partisi berbasis hash konsisten menjaga distribusi beban tetap seimbang saat simpul baru ditambahkan.',
            'Setiap keputusan desain terdistribusi selalu berada dalam spektrum kompromi antara ketersediaan layanan dan ketegasan urutan pembacaan data.',
          ],
        },
        {
          heading: 'Observabilitas dan Pemulihan Otomatis',
          paragraphs: [
            'Sistem yang tangguh dirancang dengan asumsi kegagalan parsial pasti terjadi. Antrean idempoten, batas waktu adaptif, dan pencatatan log terstruktur membantu tim rekayasa memulihkan layanan tanpa kehilangan status transaksi.',
          ],
        },
      ],
    },
  },
  {
    book: {
      id: 'book-ekonomi-kota',
      title: 'Anatomi Kota Berkelanjutan & Transportasi Publik',
      author: 'Dr. Damar Wibisono',
      category: 'Tata Kota & Ekonomi',
      year: 2024,
      isbn: '978-602-885-312-9',
      coverUrl: '/src/assets/images/cover_ekonomi_kota_1795675269279.jpg',
      accentColor: '#334155',
      description:
        'Analisis tata ruang perkotaan padat, integrasi simpul transit massal, ruang terbuka hijau, dan pembiayaan infrastruktur publik yang inklusif.',
      pdfFilename: 'anatomi-kota-berkelanjutan.pdf',
      totalCopies: 3,
      availableCopies: 3,
      createdAt: '2026-05-08T14:20:00.000Z',
    },
    pdfSpec: {
      filename: 'anatomi-kota-berkelanjutan.pdf',
      title: 'Anatomi Kota Berkelanjutan & Transportasi Publik',
      author: 'Dr. Damar Wibisono',
      category: 'Tata Kota & Ekonomi',
      year: 2024,
      isbn: '978-602-885-312-9',
      chapters: [
        {
          heading: 'Kepadatan Terukur dan Aksesibilitas Pejalan Kaki',
          paragraphs: [
            'Kota yang produktif tidak diukur dari lebar jalan raya, melainkan dari seberapa cepat warganya dapat menjangkau tempat kerja, sekolah, dan perpustakaan dengan berjalan kaki atau angkutan umum.',
            'Kawasan berorientasi transit menggabungkan hunian campuran, jalur pedestrian teduh, serta stasiun terintegrasi dalam radius 500 meter.',
          ],
        },
        {
          heading: 'Ekonomi Ruang Publik dan Infrastruktur Hijau',
          paragraphs: [
            'Taman kota dan koridor sungai yang terawat meningkatkan daya tahan iklim sekaligus mendorong interaksi lintas komunitas. Investasi pada ruang publik terbukti memberikan imbal balik ekonomi jangka panjang bagi kawasan sekitar.',
          ],
        },
        {
          heading: 'Pembiayaan Jaringan Transit Inklusif',
          paragraphs: [
            'Skema penangkapan nilai lahan dan integrasi tarif antarmoda memastikan operasional transportasi massal tetap terjangkau bagi seluruh lapisan masyarakat pekerja.',
          ],
        },
      ],
    },
  },
];

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function hoursFromNowIso(hours: number): string {
  return new Date(Date.now() + hours * 3600 * 1000).toISOString();
}

let dbCache: LibraryDatabase | null = null;

export async function initDatabase(): Promise<LibraryDatabase> {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  // Always ensure seeded PDF files exist on disk
  const pdfMetaMap = new Map<string, { pages: number; fileSizeBytes: number }>();
  for (const spec of SEED_SPECS) {
    const meta = await ensureSeedPdfExists(UPLOADS_DIR, spec.pdfSpec);
    pdfMetaMap.set(spec.book.id, meta);
  }

  if (fs.existsSync(DB_PATH)) {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    dbCache = JSON.parse(raw) as LibraryDatabase;
    syncOverdueStatusAndNotifications(dbCache);
    saveDatabase(dbCache);
    return dbCache;
  }

  const users: LibraryUser[] = [
    {
      id: 'user-budi',
      name: 'Budi Santoso',
      email: 'budi.santoso@pustakaaksara.id',
      memberCode: 'AGT-2026-014',
      role: 'member',
      department: 'Teknik Arsitektur',
    },
    {
      id: 'user-siti',
      name: 'Siti Rahma',
      email: 'siti.rahma@pustakaaksara.id',
      memberCode: 'AGT-2026-029',
      role: 'member',
      department: 'Ilmu Budaya',
    },
    {
      id: 'user-admin',
      name: 'Ratna Wijaya',
      email: 'admin@pustakaaksara.id',
      memberCode: 'ADM-001',
      role: 'admin',
      department: 'Kepala Pustakawan',
    },
  ];

  const books: Book[] = SEED_SPECS.map(({ book }) => {
    const meta = pdfMetaMap.get(book.id) || { pages: 5, fileSizeBytes: 24576 };
    return {
      ...book,
      pages: meta.pages,
      fileSizeBytes: meta.fileSizeBytes,
    };
  });

  const loans: Loan[] = [
    {
      id: 'loan-seed-1',
      bookId: 'book-arsitektur-nusantara',
      userId: 'user-budi',
      borrowedAt: hoursAgoIso(24 * 10),
      dueAt: hoursAgoIso(24 * 3), // 3 days overdue!
      returnedAt: null,
      status: 'overdue',
      lastPageRead: 3,
      reminderSentAt: hoursAgoIso(6),
      reminderCount: 1,
    },
    {
      id: 'loan-seed-2',
      bookId: 'book-filsafat-ilmu',
      userId: 'user-budi',
      borrowedAt: hoursAgoIso(24 * 6),
      dueAt: hoursFromNowIso(18), // Due in 18 hours
      returnedAt: null,
      status: 'active',
      lastPageRead: 2,
      reminderSentAt: null,
      reminderCount: 0,
    },
    {
      id: 'loan-seed-3',
      bookId: 'book-sastra-senja',
      userId: 'user-siti',
      borrowedAt: hoursAgoIso(24 * 9),
      dueAt: hoursAgoIso(24 * 2), // 2 days overdue for Siti
      returnedAt: null,
      status: 'overdue',
      lastPageRead: 4,
      reminderSentAt: null,
      reminderCount: 0,
    },
  ];

  const notifications: LibraryNotification[] = [
    {
      id: 'notif-seed-overdue-1',
      userId: 'user-budi',
      loanId: 'loan-seed-1',
      bookId: 'book-arsitektur-nusantara',
      type: 'overdue',
      title: 'Pengingat Keterlambatan Pengembalian',
      message:
        'Buku "Tektonika Kayu & Ruang Tropis Nusantara" telah melewati batas pengembalian selama 3 hari. Harap segera kembalikan atau perpanjang masa pinjam.',
      createdAt: hoursAgoIso(6),
      read: false,
    },
  ];

  dbCache = { users, books, loans, notifications };
  syncOverdueStatusAndNotifications(dbCache);
  saveDatabase(dbCache);
  return dbCache;
}

export function getDb(): LibraryDatabase {
  if (!dbCache) {
    throw new Error('Database has not been initialized');
  }
  return dbCache;
}

export function saveDatabase(db: LibraryDatabase): void {
  dbCache = db;
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

export function syncOverdueStatusAndNotifications(db: LibraryDatabase): number {
  const now = Date.now();
  let newlyGenerated = 0;

  for (const loan of db.loans) {
    if (loan.status === 'returned' || loan.returnedAt) {
      loan.status = 'returned';
      continue;
    }

    const dueTime = new Date(loan.dueAt).getTime();
    const book = db.books.find((b) => b.id === loan.bookId);
    const bookTitle = book ? book.title : 'Buku Digital';

    if (now > dueTime) {
      loan.status = 'overdue';
      const daysOverdue = Math.max(1, Math.ceil((now - dueTime) / (24 * 3600 * 1000)));

      // Check if an automatic overdue reminder already exists within the last 24h
      const hasRecentOverdueNotif = db.notifications.some(
        (n) =>
          n.loanId === loan.id &&
          n.type === 'overdue' &&
          now - new Date(n.createdAt).getTime() < 24 * 3600 * 1000
      );

      if (!hasRecentOverdueNotif) {
        db.notifications.unshift({
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          userId: loan.userId,
          loanId: loan.id,
          bookId: loan.bookId,
          type: 'overdue',
          title: 'Pengingat Pengembalian Terlambat',
          message: `Buku "${bookTitle}" telah terlambat ${daysOverdue} hari dari batas waktu pengembalian. Segera selesaikan bacaan dan kembalikan buku melalui Rak Pinjaman.`,
          createdAt: new Date().toISOString(),
          read: false,
        });
        loan.reminderSentAt = new Date().toISOString();
        loan.reminderCount += 1;
        newlyGenerated += 1;
      }
    } else {
      loan.status = 'active';
      const hoursLeft = (dueTime - now) / (3600 * 1000);
      if (hoursLeft <= 24) {
        const hasDueSoonNotif = db.notifications.some(
          (n) => n.loanId === loan.id && n.type === 'due_soon'
        );
        if (!hasDueSoonNotif) {
          db.notifications.unshift({
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            userId: loan.userId,
            loanId: loan.id,
            bookId: loan.bookId,
            type: 'due_soon',
            title: 'Batas Peminjaman Hampir Habis',
            message: `Masa pinjam buku "${bookTitle}" berakhir kurang dari ${Math.max(1, Math.ceil(hoursLeft))} jam lagi. Anda dapat memperpanjang atau mengembalikannya di Rak Pinjaman.`,
            createdAt: new Date().toISOString(),
            read: false,
          });
        }
      }
    }
  }

  return newlyGenerated;
}

export function computeStats(db: LibraryDatabase, userId: string): LibraryStats {
  const activeLoans = db.loans.filter((l) => l.status === 'active').length;
  const overdueLoans = db.loans.filter((l) => l.status === 'overdue').length;
  const totalRemindersSent = db.loans.reduce((acc, l) => acc + l.reminderCount, 0);
  const unreadNotifications = db.notifications.filter(
    (n) => n.userId === userId && !n.read
  ).length;

  return {
    totalBooks: db.books.length,
    totalCopies: db.books.reduce((acc, b) => acc + b.totalCopies, 0),
    activeLoans: activeLoans + overdueLoans,
    overdueLoans,
    totalRemindersSent,
    unreadNotifications,
  };
}
