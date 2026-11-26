import { useRef, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  BookOpen,
  CheckCircle2,
  Clock,
  FileUp,
  Send,
  Trash2,
} from 'lucide-react';
import type { Book, LibraryStats, LibraryUser, Loan } from '../types.ts';
import { formatDateId, formatFileSize, getLoanTimeInfo } from '../utils/format.ts';

interface AdminDashboardViewProps {
  books: Book[];
  loans: Loan[];
  users: LibraryUser[];
  stats: LibraryStats;
  onUploadBook: (formData: FormData) => Promise<void>;
  onDeleteBook: (bookId: string) => Promise<void>;
  onSendReminder: (loanId: string) => Promise<void>;
  onCheckAllOverdue: () => Promise<number>;
  onSimulateOverdue: (loanId: string) => Promise<void>;
  onReturnLoan: (loanId: string) => Promise<void>;
  onOpenReader: (book: Book) => void;
}

const CATEGORIES = [
  'Arsitektur',
  'Teknologi',
  'Sastra',
  'Filsafat & Sains',
  'Tata Kota & Ekonomi',
  'Sejarah',
  'Umum',
];

export function AdminDashboardView({
  books,
  loans,
  users,
  stats,
  onUploadBook,
  onDeleteBook,
  onSendReminder,
  onCheckAllOverdue,
  onSimulateOverdue,
  onReturnLoan,
  onOpenReader,
}: AdminDashboardViewProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [isbn, setIsbn] = useState('');
  const [totalCopies, setTotalCopies] = useState('3');
  const [description, setDescription] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [adminFeedback, setAdminFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const openLoans = loans.filter((l) => l.status !== 'returned');

  async function handleUploadSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pdfFile) {
      setUploadStatus({
        type: 'error',
        text: 'Pilih berkas PDF terlebih dahulu sebelum mengunggah.',
      });
      return;
    }
    setUploading(true);
    setUploadStatus(null);
    try {
      const form = new FormData();
      form.append('pdfFile', pdfFile);
      form.append('title', title);
      form.append('author', author);
      form.append('category', category);
      form.append('year', year);
      form.append('isbn', isbn);
      form.append('totalCopies', totalCopies);
      form.append('description', description);

      await onUploadBook(form);

      setTitle('');
      setAuthor('');
      setIsbn('');
      setDescription('');
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploadStatus({
        type: 'success',
        text: 'Buku PDF berhasil diunggah, dihitung jumlah halamannya, dan langsung tersedia di katalog.',
      });
    } catch (err) {
      setUploadStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengunggah PDF.',
      });
    } finally {
      setUploading(false);
    }
  }

  async function handleSendReminder(loanId: string, borrowerName: string) {
    setBusyId(loanId);
    setAdminFeedback(null);
    try {
      await onSendReminder(loanId);
      setAdminFeedback(`Pengingat keterlambatan berhasil dikirim ke ${borrowerName}.`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSweepOverdue() {
    setBusyId('sweep');
    setAdminFeedback(null);
    try {
      const count = await onCheckAllOverdue();
      setAdminFeedback(
        count > 0
          ? `Sistem mengirim ${count} notifikasi pengingat untuk seluruh pinjaman yang terlambat.`
          : 'Tidak ada pinjaman terlambat baru yang perlu dikirimkan pengingat.'
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-stone-900">
            Dasbor Admin Pustakawan
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Unggah buku PDF baru ke katalog, pantau masa pinjam anggota, dan kirim
            notifikasi pengingat keterlambatan.
          </p>
        </div>

        <button
          type="button"
          disabled={busyId === 'sweep'}
          onClick={handleSweepOverdue}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6B] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto disabled:opacity-50"
        >
          <BellRing className="w-3.5 h-3.5" />
          {busyId === 'sweep'
            ? 'Memeriksa Keterlambatan...'
            : 'Periksa & Kirim Pengingat Terlambat'}
        </button>
      </div>

      {/* 4-Column Tabular KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-stone-200 bg-white rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-stone-200">
        <div className="p-5">
          <p className="text-xs text-stone-500">Total Judul PDF</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-stone-900 mt-1">
            {stats.totalBooks}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-stone-500">Pinjaman Berjalan</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-stone-900 mt-1">
            {stats.activeLoans}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-stone-500">Terlambat Kembali</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-red-700 mt-1">
            {stats.overdueLoans}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-stone-500">Pengingat Terkirim</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-stone-900 mt-1">
            {stats.totalRemindersSent}
          </p>
        </div>
      </section>

      {adminFeedback && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{adminFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setAdminFeedback(null)}
            className="text-emerald-800 underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Upload PDF Form */}
      <section className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="border-b border-stone-100 pb-4">
          <h2 className="font-serif text-xl font-semibold text-stone-900">
            Unggah Buku PDF Baru
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            Berkas PDF yang diunggah akan langsung tersedia untuk dipinjam dan dibaca oleh
            anggota di Ruang Baca aplikasi.
          </p>
        </div>

        <form onSubmit={handleUploadSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="pdf-title"
                className="block text-xs font-medium text-stone-700 mb-1.5"
              >
                Judul Buku *
              </label>
              <input
                id="pdf-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Pengantar Tipografi Editorial"
                className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label
                htmlFor="pdf-author"
                className="block text-xs font-medium text-stone-700 mb-1.5"
              >
                Nama Penulis *
              </label>
              <input
                id="pdf-author"
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Contoh: Dr. Lestari Handayani"
                className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label
                htmlFor="pdf-category"
                className="block text-xs font-medium text-stone-700 mb-1.5"
              >
                Kategori
              </label>
              <select
                id="pdf-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-[#1E3A8A]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="pdf-year"
                  className="block text-xs font-medium text-stone-700 mb-1.5"
                >
                  Tahun
                </label>
                <input
                  id="pdf-year"
                  type="number"
                  min={1900}
                  max={2030}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div>
                <label
                  htmlFor="pdf-copies"
                  className="block text-xs font-medium text-stone-700 mb-1.5"
                >
                  Eksemplar
                </label>
                <input
                  id="pdf-copies"
                  type="number"
                  min={1}
                  max={50}
                  value={totalCopies}
                  onChange={(e) => setTotalCopies(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div>
                <label
                  htmlFor="pdf-isbn"
                  className="block text-xs font-medium text-stone-700 mb-1.5"
                >
                  ISBN (Opsional)
                </label>
                <input
                  id="pdf-isbn"
                  type="text"
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  placeholder="978-623-..."
                  className="w-full px-3 py-2 text-sm font-mono border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="pdf-description"
              className="block text-xs font-medium text-stone-700 mb-1.5"
            >
              Ringkasan Buku
            </label>
            <textarea
              id="pdf-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deskripsi singkat mengenai isi buku atau monograf..."
              className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1.5">
              Berkas Dokumen PDF (Maks. 25 MB) *
            </label>
            <label className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border border-dashed border-stone-300 rounded-xl bg-stone-50/70 hover:bg-stone-100/70 transition-colors cursor-pointer">
              <div className="flex items-center gap-3 min-w-0">
                <FileUp className="w-5 h-5 text-[#1E3A8A] shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-stone-900 truncate">
                    {pdfFile ? pdfFile.name : 'Pilih berkas .pdf dari komputer Anda'}
                  </p>
                  <p className="text-xs text-stone-500">
                    {pdfFile
                      ? `Ukuran: ${formatFileSize(pdfFile.size)}`
                      : 'Format dokumen PDF standar; jumlah halaman dihitung otomatis'}
                  </p>
                </div>
              </div>
              <span className="px-3 py-1.5 text-xs font-medium bg-white border border-stone-300 rounded-lg text-stone-800 whitespace-nowrap shrink-0">
                {pdfFile ? 'Ganti Berkas' : 'Pilih File PDF'}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                className="sr-only"
              />
            </label>
          </div>

          {uploadStatus && (
            <div
              className={`p-3.5 rounded-lg text-xs border ${
                uploadStatus.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {uploadStatus.text}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={uploading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6B] transition-colors cursor-pointer disabled:opacity-50"
            >
              <FileUp className="w-4 h-4" />
              {uploading ? 'Mengunggah PDF...' : 'Terbitkan ke Katalog'}
            </button>
          </div>
        </form>
      </section>

      {/* Loan Monitoring & Overdue Reminder Table */}
      <section className="space-y-4">
        <div>
          <h2 className="font-serif text-xl font-semibold text-stone-900">
            Pemantauan Pinjaman & Pengingat Keterlambatan ({openLoans.length})
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            Kirim notifikasi pengingat secara manual ke anggota, atau gunakan tombol
            simulasi terlambat untuk menguji sistem notifikasi pada pinjaman aktif.
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          {openLoans.length === 0 ? (
            <div className="p-8 text-center text-sm text-stone-500">
              Tidak ada pinjaman aktif saat ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50/70 text-xs text-stone-500">
                    <th className="py-3 px-4 font-medium">Peminjam</th>
                    <th className="py-3 px-4 font-medium">Judul Buku</th>
                    <th className="py-3 px-4 font-medium">Jatuh Tempo</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Pengingat</th>
                    <th className="py-3 px-4 font-medium text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {openLoans.map((loan) => {
                    const borrower = users.find((u) => u.id === loan.userId);
                    const book = books.find((b) => b.id === loan.bookId);
                    const info = getLoanTimeInfo(loan.dueAt);
                    const isBusy = busyId === loan.id;

                    return (
                      <tr key={loan.id} className="hover:bg-stone-50/60">
                        <td className="py-3 px-4">
                          <p className="font-medium text-stone-900">
                            {borrower ? borrower.name : loan.userId}
                          </p>
                          <p className="text-xs font-mono text-stone-500">
                            {borrower?.memberCode}
                          </p>
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <p className="font-medium text-stone-900 truncate">
                            {book ? book.title : loan.bookId}
                          </p>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-stone-600 whitespace-nowrap">
                          {formatDateId(loan.dueAt)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {info.isOverdue ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {info.label}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800">
                              <Clock className="w-3.5 h-3.5" />
                              {info.label}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-stone-600 text-right">
                          {loan.reminderCount}x
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleSendReminder(
                                  loan.id,
                                  borrower?.name || 'Anggota'
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#1E3A8A] text-white rounded-md hover:bg-[#172D6B] cursor-pointer disabled:opacity-50"
                            >
                              <Send className="w-3 h-3" />
                              Kirim Pengingat
                            </button>

                            {!info.isOverdue && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => onSimulateOverdue(loan.id)}
                                className="px-2.5 py-1.5 text-xs font-medium border border-stone-300 text-stone-700 rounded-md hover:bg-stone-100 cursor-pointer disabled:opacity-50"
                              >
                                Simulasi Terlambat
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onReturnLoan(loan.id)}
                              className="px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-md cursor-pointer disabled:opacity-50"
                            >
                              Selesaikan
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Catalog PDF Management Table */}
      <section className="space-y-4">
        <h2 className="font-serif text-xl font-semibold text-stone-900">
          Daftar Dokumen PDF Terdaftar ({books.length})
        </h2>

        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/70 text-xs text-stone-500">
                  <th className="py-3 px-4 font-medium">Judul & Penulis</th>
                  <th className="py-3 px-4 font-medium">Kategori</th>
                  <th className="py-3 px-4 font-medium text-right">Halaman</th>
                  <th className="py-3 px-4 font-medium text-right">Ukuran PDF</th>
                  <th className="py-3 px-4 font-medium text-right">Tersedia</th>
                  <th className="py-3 px-4 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {books.map((book) => (
                  <tr key={book.id} className="hover:bg-stone-50/60">
                    <td className="py-3 px-4">
                      <p className="font-medium text-stone-900">{book.title}</p>
                      <p className="text-xs text-stone-500">{book.author}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-stone-600">{book.category}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-stone-600 text-right">
                      {book.pages}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-stone-600 text-right">
                      {formatFileSize(book.fileSizeBytes)}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-stone-900 text-right">
                      {book.availableCopies}/{book.totalCopies}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenReader(book)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-stone-300 text-stone-800 rounded-md hover:bg-stone-100 cursor-pointer"
                        >
                          <BookOpen className="w-3 h-3" />
                          Pratinjau
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBook(book.id)}
                          title="Hapus buku"
                          className="p-1.5 text-stone-500 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
