import { useState } from 'react';
import { AlertTriangle, BookOpen, CalendarClock, CheckCircle2, RotateCcw } from 'lucide-react';
import type { Book, Loan } from '../types.ts';
import { formatDateId, getLoanTimeInfo } from '../utils/format.ts';
import { BookCover } from './BookCover.tsx';

interface MyLoansViewProps {
  books: Book[];
  loans: Loan[];
  onOpenReader: (book: Book, loan: Loan) => void;
  onReturnLoan: (loanId: string) => Promise<void>;
  onExtendLoan: (loanId: string) => Promise<void>;
  onNavigateCatalog: () => void;
}

export function MyLoansView({
  books,
  loans,
  onOpenReader,
  onReturnLoan,
  onExtendLoan,
  onNavigateCatalog,
}: MyLoansViewProps) {
  const [busyLoanId, setBusyLoanId] = useState<string | null>(null);

  const openLoans = loans.filter((l) => l.status === 'active' || l.status === 'overdue');
  const overdueLoans = openLoans.filter((l) => getLoanTimeInfo(l.dueAt).isOverdue);
  const returnedLoans = loans.filter((l) => l.status === 'returned');

  async function handleAction(loanId: string, fn: (id: string) => Promise<void>) {
    setBusyLoanId(loanId);
    try {
      await fn(loanId);
    } finally {
      setBusyLoanId(null);
    }
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-stone-900">
            Rak Pinjaman Saya
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Lanjutkan membaca dokumen PDF yang sedang Anda pinjam atau kelola batas
            pengembalian.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateCatalog}
          className="px-4 py-2 text-xs font-medium border border-stone-300 text-stone-800 bg-white rounded-lg hover:bg-stone-100 transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          Pinjam Buku Lain
        </button>
      </div>

      {/* Overdue Warning Notice */}
      {overdueLoans.length > 0 && (
        <div className="p-5 bg-red-50 border border-red-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-red-900">
                Ada {overdueLoans.length} pinjaman melewati batas waktu pengembalian
              </h2>
              <p className="text-xs text-red-800 mt-1 leading-relaxed">
                Sistem pengingat otomatis telah mencatat keterlambatan pada akun Anda.
                Silakan kembalikan buku yang sudah selesai dibaca atau ajukan perpanjangan 7
                hari.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Active & Overdue Loans */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-stone-900">
          Sedang Dipinjam ({openLoans.length})
        </h2>

        {openLoans.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-3">
            <p className="font-serif text-lg text-stone-900">
              Rak pinjaman Anda sedang kosong.
            </p>
            <p className="text-sm text-stone-500 max-w-md mx-auto">
              Jelajahi katalog buku digital untuk meminjam dan membacanya langsung melalui
              aplikasi.
            </p>
            <button
              type="button"
              onClick={onNavigateCatalog}
              className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6B] cursor-pointer"
            >
              Buka Katalog Buku
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {openLoans.map((loan) => {
              const book = books.find((b) => b.id === loan.bookId);
              if (!book) return null;
              const info = getLoanTimeInfo(loan.dueAt);
              const progressPct = Math.min(
                100,
                Math.round((loan.lastPageRead / Math.max(1, book.pages)) * 100)
              );
              const isBusy = busyLoanId === loan.id;

              return (
                <div
                  key={loan.id}
                  className={`bg-white border rounded-xl p-5 flex flex-col sm:flex-row gap-5 ${
                    info.isOverdue ? 'border-red-300' : 'border-stone-200'
                  }`}
                >
                  <BookCover
                    book={book}
                    className="w-28 sm:w-32 aspect-[3/4] rounded-lg shrink-0"
                  />

                  <div className="flex-1 flex flex-col justify-between min-w-0 space-y-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs mb-1.5">
                        {info.isOverdue ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {info.label}
                          </span>
                        ) : info.severity === 'soon' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                            <CalendarClock className="w-3.5 h-3.5" />
                            {info.label}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-800">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Aktif · {info.label}
                          </span>
                        )}
                      </div>

                      <h3 className="font-serif text-xl font-semibold text-stone-900 leading-snug">
                        {book.title}
                      </h3>
                      <p className="text-xs text-stone-600 mt-1">
                        {book.author} · Jatuh tempo{' '}
                        <span className="font-mono tabular-nums">
                          {formatDateId(loan.dueAt)}
                        </span>
                      </p>

                      {/* Reading Progress */}
                      <div className="mt-4 space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-stone-500">
                          <span>Kemajuan Baca</span>
                          <span className="font-mono tabular-nums">
                            Hal. {loan.lastPageRead} / {book.pages} ({progressPct}%)
                          </span>
                        </div>
                        <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#1E3A8A]"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => onOpenReader(book, loan)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6B] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        Baca PDF
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAction(loan.id, onExtendLoan)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-stone-300 text-stone-800 bg-white rounded-lg hover:bg-stone-100 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Perpanjang (+7 Hari)
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAction(loan.id, onReturnLoan)}
                        className="px-3.5 py-2 text-xs font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                      >
                        Kembalikan
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Returned History Table */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-stone-900">
          Riwayat Pengembalian ({returnedLoans.length})
        </h2>

        {returnedLoans.length === 0 ? (
          <p className="text-sm text-stone-500">
            Belum ada riwayat peminjaman yang selesai dikembalikan.
          </p>
        ) : (
          <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50/70 text-xs text-stone-500">
                    <th className="py-3 px-4 font-medium">Judul Buku</th>
                    <th className="py-3 px-4 font-medium">Tanggal Pinjam</th>
                    <th className="py-3 px-4 font-medium">Tanggal Kembali</th>
                    <th className="py-3 px-4 font-medium text-right">Halaman Terakhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {returnedLoans.map((loan) => {
                    const book = books.find((b) => b.id === loan.bookId);
                    return (
                      <tr key={loan.id} className="hover:bg-stone-50/60">
                        <td className="py-3 px-4 font-medium text-stone-900">
                          {book ? book.title : loan.bookId}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-stone-600">
                          {formatDateId(loan.borrowedAt)}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-stone-600">
                          {loan.returnedAt ? formatDateId(loan.returnedAt) : '-'}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-stone-600 text-right">
                          Hal. {loan.lastPageRead}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
