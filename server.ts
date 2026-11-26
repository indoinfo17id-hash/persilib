import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { PDFDocument } from 'pdf-lib';
import { createServer as createViteServer } from 'vite';
import {
  UPLOADS_DIR,
  computeStats,
  getDb,
  initDatabase,
  saveDatabase,
  syncOverdueStatusAndNotifications,
} from './server/db.ts';
import type { Book, LibraryNotification, Loan } from './src/types.ts';

const PORT = 3000;

const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const safeBase = file.originalname
      .toLowerCase()
      .replace(/[^a-z0-9.-]+/g, '-')
      .replace(/-+/g, '-');
    cb(null, `${Date.now()}-${safeBase}`);
  },
});

const upload = multer({
  storage: uploadStorage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const isPdf =
      file.mimetype === 'application/pdf' ||
      file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      cb(new Error('Hanya berkas PDF yang diperbolehkan.'));
      return;
    }
    cb(null, true);
  },
});

async function startServer() {
  await initDatabase();

  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/bootstrap', (req, res) => {
    const db = getDb();
    const generated = syncOverdueStatusAndNotifications(db);
    if (generated > 0) {
      saveDatabase(db);
    }

    const requestedUserId =
      typeof req.query.userId === 'string' ? req.query.userId : 'user-budi';
    const currentUser =
      db.users.find((u) => u.id === requestedUserId) || db.users[0];

    res.json({
      users: db.users,
      currentUser,
      books: db.books,
      loans: db.loans,
      notifications: db.notifications,
      stats: computeStats(db, currentUser.id),
    });
  });

  app.post('/api/books/:id/borrow', (req, res) => {
    const db = getDb();
    syncOverdueStatusAndNotifications(db);

    const bookId = req.params.id;
    const { userId, durationDays } = req.body as {
      userId?: string;
      durationDays?: number;
    };

    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }

    const book = db.books.find((b) => b.id === bookId);
    if (!book) {
      res.status(404).json({ error: 'Buku tidak ditemukan.' });
      return;
    }

    const existingLoan = db.loans.find(
      (l) =>
        l.bookId === bookId &&
        l.userId === user.id &&
        (l.status === 'active' || l.status === 'overdue')
    );

    if (existingLoan) {
      res.status(400).json({ error: 'Anda masih memiliki pinjaman aktif untuk buku ini.' });
      return;
    }

    if (book.availableCopies <= 0) {
      res.status(400).json({ error: 'Seluruh eksemplar digital sedang dipinjam.' });
      return;
    }

    const days = Math.min(30, Math.max(1, Number(durationDays) || 7));
    const now = new Date();
    const due = new Date(now.getTime() + days * 24 * 3600 * 1000);

    const loan: Loan = {
      id: `loan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      bookId: book.id,
      userId: user.id,
      borrowedAt: now.toISOString(),
      dueAt: due.toISOString(),
      returnedAt: null,
      status: 'active',
      lastPageRead: 1,
      reminderSentAt: null,
      reminderCount: 0,
    };

    book.availableCopies -= 1;
    db.loans.unshift(loan);

    const notif: LibraryNotification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: user.id,
      loanId: loan.id,
      bookId: book.id,
      type: 'borrowed',
      title: 'Peminjaman Berhasil',
      message: `Anda meminjam "${book.title}" selama ${days} hari. Buku kini siap dibaca di Ruang Baca PDF.`,
      createdAt: now.toISOString(),
      read: false,
    };
    db.notifications.unshift(notif);

    saveDatabase(db);
    res.status(201).json({ loan, book, notification: notif });
  });

  app.post('/api/loans/:id/return', (req, res) => {
    const db = getDb();
    const loan = db.loans.find((l) => l.id === req.params.id);
    if (!loan) {
      res.status(404).json({ error: 'Data peminjaman tidak ditemukan.' });
      return;
    }
    if (loan.status === 'returned') {
      res.status(400).json({ error: 'Buku sudah dikembalikan sebelumnya.' });
      return;
    }

    const book = db.books.find((b) => b.id === loan.bookId);
    loan.status = 'returned';
    loan.returnedAt = new Date().toISOString();

    if (book && book.availableCopies < book.totalCopies) {
      book.availableCopies += 1;
    }

    db.notifications.unshift({
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: loan.userId,
      loanId: loan.id,
      bookId: loan.bookId,
      type: 'returned',
      title: 'Pengembalian Tercatat',
      message: `Terima kasih telah mengembalikan "${book ? book.title : 'buku'}" ke koleksi Pustaka Aksara.`,
      createdAt: new Date().toISOString(),
      read: false,
    });

    saveDatabase(db);
    res.json({ loan, book });
  });

  app.post('/api/loans/:id/extend', (req, res) => {
    const db = getDb();
    const loan = db.loans.find((l) => l.id === req.params.id);
    if (!loan || loan.status === 'returned') {
      res.status(404).json({ error: 'Pinjaman aktif tidak ditemukan.' });
      return;
    }

    const baseTime = Math.max(Date.now(), new Date(loan.dueAt).getTime());
    loan.dueAt = new Date(baseTime + 7 * 24 * 3600 * 1000).toISOString();
    loan.status = 'active';

    const book = db.books.find((b) => b.id === loan.bookId);
    db.notifications.unshift({
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: loan.userId,
      loanId: loan.id,
      bookId: loan.bookId,
      type: 'borrowed',
      title: 'Masa Pinjam Diperpanjang',
      message: `Masa peminjaman "${book ? book.title : 'buku'}" diperpanjang 7 hari hingga ${new Date(loan.dueAt).toLocaleDateString('id-ID')}.`,
      createdAt: new Date().toISOString(),
      read: false,
    });

    saveDatabase(db);
    res.json({ loan });
  });

  app.patch('/api/loans/:id/progress', (req, res) => {
    const db = getDb();
    const loan = db.loans.find((l) => l.id === req.params.id);
    if (!loan) {
      res.status(404).json({ error: 'Pinjaman tidak ditemukan.' });
      return;
    }

    const page = Number((req.body as { lastPageRead?: number }).lastPageRead);
    if (Number.isFinite(page) && page >= 1) {
      loan.lastPageRead = Math.floor(page);
      saveDatabase(db);
    }
    res.json({ loan });
  });

  app.get('/api/books/:id/pdf', (req, res) => {
    const db = getDb();
    const book = db.books.find((b) => b.id === req.params.id);
    if (!book) {
      res.status(404).json({ error: 'Buku tidak ditemukan.' });
      return;
    }

    const pdfPath = path.join(UPLOADS_DIR, book.pdfFilename);
    if (!fs.existsSync(pdfPath)) {
      res.status(404).json({ error: 'Berkas PDF tidak ditemukan di server.' });
      return;
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${book.pdfFilename}"`);
    res.sendFile(pdfPath);
  });

  app.post('/api/admin/books', upload.single('pdfFile'), async (req, res) => {
    try {
      const db = getDb();
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Berkas PDF wajib diunggah.' });
        return;
      }

      const body = req.body as {
        title?: string;
        author?: string;
        category?: string;
        year?: string;
        isbn?: string;
        totalCopies?: string;
        description?: string;
      };

      const title = (body.title || '').trim();
      const author = (body.author || '').trim();
      if (!title || !author) {
        fs.unlinkSync(file.path);
        res.status(400).json({ error: 'Judul buku dan nama penulis wajib diisi.' });
        return;
      }

      const pdfBytes = fs.readFileSync(file.path);
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const pageCount = pdfDoc.getPageCount();

      const copies = Math.max(1, Math.min(50, Number(body.totalCopies) || 3));
      const newBook: Book = {
        id: `book-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        author,
        category: (body.category || 'Umum').trim(),
        year: Number(body.year) || new Date().getFullYear(),
        isbn: (body.isbn || `978-623-${Math.floor(100 + Math.random() * 899)}-${Math.floor(10 + Math.random() * 89)}-0`).trim(),
        pages: pageCount,
        coverUrl: '',
        accentColor: '#1E3A8A',
        description:
          (body.description || '').trim() ||
          `Dokumen PDF resmi "${title}" karya ${author}, tersedia untuk peminjaman daring dan pembacaan langsung di aplikasi.`,
        pdfFilename: file.filename,
        fileSizeBytes: file.size,
        totalCopies: copies,
        availableCopies: copies,
        createdAt: new Date().toISOString(),
      };

      db.books.unshift(newBook);
      saveDatabase(db);
      res.status(201).json({ book: newBook });
    } catch (err) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      res.status(400).json({
        error:
          err instanceof Error
            ? `Gagal memproses berkas PDF: ${err.message}`
            : 'Berkas PDF tidak valid.',
      });
    }
  });

  app.delete('/api/admin/books/:id', (req, res) => {
    const db = getDb();
    const bookIndex = db.books.findIndex((b) => b.id === req.params.id);
    if (bookIndex === -1) {
      res.status(404).json({ error: 'Buku tidak ditemukan.' });
      return;
    }

    const hasOpenLoan = db.loans.some(
      (l) => l.bookId === req.params.id && l.status !== 'returned'
    );
    if (hasOpenLoan) {
      res.status(400).json({
        error: 'Buku tidak dapat dihapus karena masih ada anggota yang meminjam.',
      });
      return;
    }

    const [removed] = db.books.splice(bookIndex, 1);
    const pdfPath = path.join(UPLOADS_DIR, removed.pdfFilename);
    if (fs.existsSync(pdfPath)) {
      fs.unlinkSync(pdfPath);
    }
    saveDatabase(db);
    res.json({ deletedId: removed.id });
  });

  app.post('/api/admin/reminders/send', (req, res) => {
    const db = getDb();
    const { loanId } = req.body as { loanId?: string };
    const loan = db.loans.find((l) => l.id === loanId);
    if (!loan || loan.status === 'returned') {
      res.status(404).json({ error: 'Pinjaman aktif tidak ditemukan.' });
      return;
    }

    const book = db.books.find((b) => b.id === loan.bookId);
    const dueTime = new Date(loan.dueAt).getTime();
    const daysOverdue = Math.max(
      1,
      Math.ceil((Date.now() - dueTime) / (24 * 3600 * 1000))
    );
    const isOverdue = Date.now() > dueTime;

    const notif: LibraryNotification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: loan.userId,
      loanId: loan.id,
      bookId: loan.bookId,
      type: 'admin_reminder',
      title: isOverdue
        ? 'Pengingat Resmi Admin: Pinjaman Terlambat'
        : 'Pengingat Pengembalian dari Admin',
      message: isOverdue
        ? `Pustakawan mengingatkan bahwa buku "${book ? book.title : 'Digital'}" sudah terlambat ${daysOverdue} hari. Mohon segera lakukan pengembalian atau perpanjangan.`
        : `Pustakawan mengingatkan batas waktu pengembalian buku "${book ? book.title : 'Digital'}" jatuh pada ${new Date(loan.dueAt).toLocaleDateString('id-ID')}.`,
      createdAt: new Date().toISOString(),
      read: false,
    };

    loan.reminderSentAt = new Date().toISOString();
    loan.reminderCount += 1;
    db.notifications.unshift(notif);
    saveDatabase(db);

    res.json({ notification: notif, loan });
  });

  app.post('/api/admin/reminders/check-all', (_req, res) => {
    const db = getDb();
    const overdueLoans = db.loans.filter((l) => {
      if (l.status === 'returned') return false;
      return Date.now() > new Date(l.dueAt).getTime();
    });

    let dispatched = 0;
    for (const loan of overdueLoans) {
      loan.status = 'overdue';
      const book = db.books.find((b) => b.id === loan.bookId);
      const daysOverdue = Math.max(
        1,
        Math.ceil((Date.now() - new Date(loan.dueAt).getTime()) / (24 * 3600 * 1000))
      );

      db.notifications.unshift({
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userId: loan.userId,
        loanId: loan.id,
        bookId: loan.bookId,
        type: 'overdue',
        title: 'Pengingat Otomatis: Buku Terlambat',
        message: `Sistem mendeteksi keterlambatan ${daysOverdue} hari untuk buku "${book ? book.title : 'Digital'}". Harap segera dikembalikan agar kuota pinjam Anda kembali normal.`,
        createdAt: new Date().toISOString(),
        read: false,
      });

      loan.reminderSentAt = new Date().toISOString();
      loan.reminderCount += 1;
      dispatched += 1;
    }

    saveDatabase(db);
    res.json({ dispatched });
  });

  app.post('/api/admin/loans/:id/simulate-overdue', (req, res) => {
    const db = getDb();
    const loan = db.loans.find((l) => l.id === req.params.id);
    if (!loan || loan.status === 'returned') {
      res.status(404).json({ error: 'Pinjaman aktif tidak ditemukan.' });
      return;
    }

    // Set due date to 2 days ago to demonstrate overdue notification flow
    loan.dueAt = new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString();
    loan.status = 'overdue';
    syncOverdueStatusAndNotifications(db);
    saveDatabase(db);

    res.json({ loan });
  });

  app.post('/api/notifications/mark-read', (req, res) => {
    const db = getDb();
    const { userId, notificationId } = req.body as {
      userId?: string;
      notificationId?: string;
    };

    for (const n of db.notifications) {
      if (notificationId && n.id === notificationId) {
        n.read = true;
      } else if (!notificationId && userId && n.userId === userId) {
        n.read = true;
      }
    }

    saveDatabase(db);
    res.json({ ok: true });
  });

  // Error handler for multer
  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (err) {
        res.status(400).json({ error: err.message });
        return;
      }
      next();
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pustaka Aksara server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
