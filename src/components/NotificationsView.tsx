import { useMemo, useState } from 'react';
import { AlertTriangle, Bell, Check, CheckCheck, Clock } from 'lucide-react';
import type { Book, LibraryNotification, Loan } from '../types.ts';
import { formatDateTimeId } from '../utils/format.ts';

interface NotificationsViewProps {
  notifications: LibraryNotification[];
  books: Book[];
  loans: Loan[];
  onMarkRead: (notificationId?: string) => Promise<void>;
  onOpenReader: (book: Book, loan?: Loan) => void;
  onNavigateLoans: () => void;
}

export function NotificationsView({
  notifications,
  books,
  loans,
  onMarkRead,
  onOpenReader,
  onNavigateLoans,
}: NotificationsViewProps) {
  const [filter, setFilter] = useState<'all' | 'overdue' | 'activity'>('all');

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === 'overdue') {
        return n.type === 'overdue' || n.type === 'admin_reminder' || n.type === 'due_soon';
      }
      if (filter === 'activity') {
        return n.type === 'borrowed' || n.type === 'returned';
      }
      return true;
    });
  }, [notifications, filter]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-stone-900">
            Notifikasi & Pengingat Pengembalian
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Peringatan otomatis keterlambatan buku, pengingat dari pustakawan, dan riwayat
            transaksi peminjaman.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => onMarkRead()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-stone-300 text-stone-800 bg-white rounded-lg hover:bg-stone-100 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Tandai Semua Dibaca ({unreadCount})
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-stone-100 border border-stone-200 rounded-lg">
        {(
          [
            { id: 'all', label: 'Semua' },
            { id: 'overdue', label: 'Keterlambatan & Tenggat' },
            { id: 'activity', label: 'Aktivitas Pinjaman' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              filter === tab.id
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-2">
          <Bell className="w-6 h-6 text-stone-400 mx-auto" />
          <p className="font-serif text-lg text-stone-900">
            Belum ada notifikasi pada kategori ini.
          </p>
          <p className="text-sm text-stone-500">
            Pengingat pengembalian akan muncul di sini saat mendekati jatuh tempo atau
            terjadi keterlambatan.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((notif) => {
            const isOverdueAlert =
              notif.type === 'overdue' || notif.type === 'admin_reminder';
            const isSoon = notif.type === 'due_soon';
            const relatedBook = notif.bookId
              ? books.find((b) => b.id === notif.bookId)
              : undefined;
            const relatedLoan = notif.loanId
              ? loans.find((l) => l.id === notif.loanId)
              : undefined;

            return (
              <div
                key={notif.id}
                className={`p-5 rounded-xl border transition-colors ${
                  isOverdueAlert
                    ? 'bg-red-50/70 border-red-200'
                    : isSoon
                    ? 'bg-amber-50/60 border-amber-200'
                    : 'bg-white border-stone-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    {isOverdueAlert ? (
                      <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                    ) : isSoon ? (
                      <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    ) : (
                      <Bell className="w-5 h-5 text-[#1E3A8A] shrink-0 mt-0.5" />
                    )}

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-stone-900">
                          {notif.title}
                        </h3>
                        {!notif.read && (
                          <span className="text-[11px] font-semibold text-[#1E3A8A]">
                            · Baru
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-stone-700 leading-relaxed">
                        {notif.message}
                      </p>
                      <p className="text-xs font-mono tabular-nums text-stone-500 pt-1">
                        {formatDateTimeId(notif.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 sm:pl-4">
                    {relatedBook && relatedLoan && relatedLoan.status !== 'returned' && (
                      <button
                        type="button"
                        onClick={() => onOpenReader(relatedBook, relatedLoan)}
                        className="px-3 py-1.5 text-xs font-medium bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6B] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Baca Buku
                      </button>
                    )}

                    {isOverdueAlert && (
                      <button
                        type="button"
                        onClick={onNavigateLoans}
                        className="px-3 py-1.5 text-xs font-medium border border-red-300 text-red-900 bg-white rounded-lg hover:bg-red-100/60 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Kelola Pinjaman
                      </button>
                    )}

                    {!notif.read && (
                      <button
                        type="button"
                        onClick={() => onMarkRead(notif.id)}
                        title="Tandai sudah dibaca"
                        className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-200/50 transition-colors cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
