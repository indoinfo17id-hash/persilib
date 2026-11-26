import { useState } from 'react';
import { BookOpen, Clock, X, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { Book, Loan } from '../types.ts';
import { formatDateId, formatFileSize, getLoanTimeInfo } from '../utils/format.ts';
import { BookCover } from './BookCover.tsx';

interface BookDetailModalProps {
  book: Book;
  activeLoan: Loan | undefined;
  isAdmin: boolean;
  onClose: () => void;
  onBorrow: (bookId: string, durationDays: number) => Promise<void>;
  onOpenReader: (book: Book, loan?: Loan) => void;
  onReturnLoan: (loanId: string) => Promise<void>;
}

export function BookDetailModal({
  book,
  activeLoan,
  isAdmin,
  onClose,
  onBorrow,
  onOpenReader,
  onReturnLoan,
}: BookDetailModalProps) {
  const [durationDays, setDurationDays] = useState(7);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loanInfo = activeLoan ? getLoanTimeInfo(activeLoan.dueAt) : null;

  async function handleBorrow() {
    setSubmitting(true);
    setError(null);
    try {
      await onBorrow(book.id, durationDays);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal meminjam buku.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReturn() {
    if (!activeLoan) return;
    setSubmitting(true);
    setError(null);
    try {
      await onReturnLoan(activeLoan.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengembalikan buku.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-detail-title"
    >
      <div className="bg-[#FAF9F6] border border-stone-200 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200">
          <p className="text-xs text-stone-500 font-medium">
            Detail Katalog · <span className="font-mono">{book.isbn}</span>
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail buku"
            className="p-2 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5">
            <BookCover book={book} className="aspect-[3/4] w-full rounded-xl" />
          </div>

          <div className="md:col-span-7 flex flex-col justify-between space-y-6">
            <div>
              <p className="text-xs text-stone-500 mb-2">
                {book.category} · {book.year} ·{' '}
                <span className="font-mono tabular-nums">{book.pages} halaman PDF</span>
              </p>
              <h2
                id="book-detail-title"
                className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900 leading-tight"
              >
                {book.title}
              </h2>
              <p className="text-sm font-medium text-stone-700 mt-2">
                Oleh {book.author}
              </p>

              <p className="text-sm text-stone-600 leading-relaxed mt-5">
                {book.description}
              </p>

              <dl className="mt-6 pt-5 border-t border-stone-200 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-stone-500">Ketersediaan Lisensi</dt>
                  <dd className="font-mono tabular-nums text-stone-900 font-medium mt-1">
                    {book.availableCopies} / {book.totalCopies} eksemplar tersedia
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-500">Ukuran Dokumen</dt>
                  <dd className="font-mono tabular-nums text-stone-900 font-medium mt-1">
                    PDF · {formatFileSize(book.fileSizeBytes)}
                  </dd>
                </div>
              </dl>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="pt-4 border-t border-stone-200 space-y-4">
              {activeLoan ? (
                <div className="space-y-4">
                  <div
                    className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                      loanInfo?.isOverdue
                        ? 'bg-red-50 border-red-200 text-red-800'
                        : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                    }`}
                  >
                    {loanInfo?.isOverdue ? (
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                    )}
                    <div>
                      <p className="font-semibold">
                        {loanInfo?.isOverdue
                          ? `Pinjaman Terlambat (${loanInfo.label})`
                          : 'Sedang Anda Pinjam'}
                      </p>
                      <p className="mt-0.5 opacity-90">
                        Jatuh tempo: {formatDateId(activeLoan.dueAt)} · Terakhir dibaca:
                        Halaman {activeLoan.lastPageRead}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenReader(book, activeLoan)}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6B] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="w-4 h-4" />
                      Baca di Aplikasi
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleReturn}
                      className="px-4 py-2.5 text-sm font-medium border border-stone-300 text-stone-800 bg-white rounded-lg hover:bg-stone-100 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      Kembalikan Buku
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-2">
                      Durasi Peminjaman Daring
                    </label>
                    <div className="inline-flex items-center gap-1 p-1 bg-stone-100 rounded-lg border border-stone-200">
                      {[7, 14, 21].map((days) => (
                        <button
                          key={days}
                          type="button"
                          onClick={() => setDurationDays(days)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                            durationDays === days
                              ? 'bg-white text-stone-900 shadow-sm'
                              : 'text-stone-600 hover:text-stone-900'
                          }`}
                        >
                          {days} Hari
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={submitting || book.availableCopies <= 0}
                      onClick={handleBorrow}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6B] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Clock className="w-4 h-4" />
                      {submitting
                        ? 'Memproses Pinjaman...'
                        : book.availableCopies > 0
                        ? 'Pinjam & Baca Sekarang'
                        : 'Eksemplar Sedang Penuh'}
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onOpenReader(book)}
                        className="px-4 py-2.5 text-sm font-medium border border-stone-300 text-stone-800 bg-white rounded-lg hover:bg-stone-100 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Pratinjau PDF (Admin)
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
