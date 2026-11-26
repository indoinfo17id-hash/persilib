import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import { BookDetailModal } from './components/BookDetailModal.tsx';
import { CatalogView } from './components/CatalogView.tsx';
import { MyLoansView } from './components/MyLoansView.tsx';
import { NotificationsView } from './components/NotificationsView.tsx';
import { PdfReaderModal } from './components/PdfReaderModal.tsx';
import { type AppView, TopBar } from './components/TopBar.tsx';
import type { Book, BootstrapResponse, Loan } from './types.ts';
import { getLoanTimeInfo } from './utils/format.ts';

export default function App() {
  const [data, setData] = useState<BootstrapResponse | null>(null);
  const [activeUserId, setActiveUserId] = useState<string>('user-budi');
  const [activeView, setActiveView] = useState<AppView>('catalog');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [readerState, setReaderState] = useState<{ book: Book; loan?: Loan } | null>(
    null
  );
  const [dismissedOverdueBanner, setDismissedOverdueBanner] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchBootstrap = useCallback(async (userId: string) => {
    try {
      const res = await fetch(`/api/bootstrap?userId=${encodeURIComponent(userId)}`);
      if (!res.ok) {
        throw new Error('Gagal memuat data perpustakaan.');
      }
      const json = (await res.json()) as BootstrapResponse;
      setData(json);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBootstrap(activeUserId);
  }, [activeUserId, fetchBootstrap]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const userLoans = useMemo(() => {
    if (!data) return [];
    return data.loans.filter((l) => l.userId === data.currentUser.id);
  }, [data]);

  const userNotifications = useMemo(() => {
    if (!data) return [];
    return data.notifications.filter((n) => n.userId === data.currentUser.id);
  }, [data]);

  const overdueLoansForUser = useMemo(() => {
    return userLoans.filter(
      (l) => l.status !== 'returned' && getLoanTimeInfo(l.dueAt).isOverdue
    );
  }, [userLoans]);

  function handleSwitchUser(userId: string) {
    setActiveUserId(userId);
    setDismissedOverdueBanner(false);
    const target = data?.users.find((u) => u.id === userId);
    if (target?.role === 'admin') {
      setActiveView('admin');
    } else if (activeView === 'admin') {
      setActiveView('catalog');
    }
  }

  async function handleBorrow(bookId: string, durationDays: number) {
    if (!data) return;
    const res = await fetch(`/api/books/${bookId}/borrow`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: data.currentUser.id, durationDays }),
    });
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      throw new Error(body.error || 'Gagal meminjam buku.');
    }
    await fetchBootstrap(data.currentUser.id);
    setSelectedBook(null);
    setToastMessage('Buku berhasil dipinjam dan ditambahkan ke Rak Pinjaman Anda.');
  }

  async function handleReturnLoan(loanId: string) {
    if (!data) return;
    const res = await fetch(`/api/loans/${loanId}/return`, { method: 'POST' });
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      throw new Error(body.error || 'Gagal mengembalikan buku.');
    }
    await fetchBootstrap(data.currentUser.id);
    setSelectedBook(null);
    setToastMessage('Pengembalian buku berhasil dicatat.');
  }

  async function handleExtendLoan(loanId: string) {
    if (!data) return;
    const res = await fetch(`/api/loans/${loanId}/extend`, { method: 'POST' });
    if (!res.ok) {
      throw new Error('Gagal memperpanjang masa pinjam.');
    }
    await fetchBootstrap(data.currentUser.id);
    setToastMessage('Masa pinjam berhasil diperpanjang 7 hari.');
  }

  const handleSaveProgress = useCallback(
    async (loanId: string, page: number) => {
      await fetch(`/api/loans/${loanId}/progress`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lastPageRead: page }),
      }).catch(() => {});
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          loans: prev.loans.map((l) =>
            l.id === loanId ? { ...l, lastPageRead: page } : l
          ),
        };
      });
    },
    []
  );

  async function handleMarkRead(notificationId?: string) {
    if (!data) return;
    await fetch('/api/notifications/mark-read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: data.currentUser.id, notificationId }),
    });
    await fetchBootstrap(data.currentUser.id);
  }

  async function handleUploadBook(formData: FormData) {
    if (!data) return;
    const res = await fetch('/api/admin/books', {
      method: 'POST',
      body: formData,
    });
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      throw new Error(body.error || 'Gagal mengunggah dokumen PDF.');
    }
    await fetchBootstrap(data.currentUser.id);
  }

  async function handleDeleteBook(bookId: string) {
    if (!data) return;
    const res = await fetch(`/api/admin/books/${bookId}`, { method: 'DELETE' });
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      setToastMessage(body.error || 'Buku tidak dapat dihapus.');
      return;
    }
    await fetchBootstrap(data.currentUser.id);
    setToastMessage('Buku telah dihapus dari katalog.');
  }

  async function handleSendReminder(loanId: string) {
    if (!data) return;
    const res = await fetch('/api/admin/reminders/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loanId }),
    });
    if (!res.ok) {
      throw new Error('Gagal mengirim pengingat.');
    }
    await fetchBootstrap(data.currentUser.id);
  }

  async function handleCheckAllOverdue(): Promise<number> {
    if (!data) return 0;
    const res = await fetch('/api/admin/reminders/check-all', { method: 'POST' });
    const body = (await res.json()) as { dispatched: number };
    await fetchBootstrap(data.currentUser.id);
    return body.dispatched || 0;
  }

  async function handleSimulateOverdue(loanId: string) {
    if (!data) return;
    await fetch(`/api/admin/loans/${loanId}/simulate-overdue`, { method: 'POST' });
    await fetchBootstrap(data.currentUser.id);
    setToastMessage('Pinjaman disimulasikan terlambat dan notifikasi pengingat dibuat.');
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#1E3A8A] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-stone-600">Memuat Pustaka Aksara...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
        <div className="max-w-md bg-white border border-red-200 rounded-xl p-6 text-center space-y-3">
          <h1 className="font-serif text-xl font-semibold text-stone-900">
            Gagal Memuat Perpustakaan
          </h1>
          <p className="text-sm text-stone-600">{error}</p>
          <button
            type="button"
            onClick={() => fetchBootstrap(activeUserId)}
            className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] text-white rounded-lg cursor-pointer"
          >
            Muat Ulang
          </button>
        </div>
      </div>
    );
  }

  const activeLoanForSelectedBook = selectedBook
    ? userLoans.find(
        (l) =>
          l.bookId === selectedBook.id &&
          (l.status === 'active' || l.status === 'overdue')
      )
    : undefined;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-stone-900 flex flex-col">
      <TopBar
        activeView={activeView}
        onNavigate={setActiveView}
        users={data.users}
        currentUser={data.currentUser}
        onSwitchUser={handleSwitchUser}
        unreadCount={data.stats.unreadNotifications}
        overdueCount={overdueLoansForUser.length}
      />

      {/* Inline Overdue Reminder Strip */}
      {overdueLoansForUser.length > 0 &&
        !dismissedOverdueBanner &&
        activeView !== 'loans' && (
          <div className="bg-red-50 border-b border-red-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-red-900">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                <span>
                  Pengingat: Anda memiliki{' '}
                  <strong>{overdueLoansForUser.length} buku terlambat</strong> yang
                  melewati tenggat pengembalian.
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveView('loans')}
                  className="font-semibold underline hover:text-red-950 cursor-pointer"
                >
                  Periksa Rak Pinjaman
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedOverdueBanner(true)}
                  aria-label="Tutup pengingat"
                  className="p-1 hover:bg-red-100 rounded cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {activeView === 'catalog' && (
          <CatalogView
            books={data.books}
            userLoans={userLoans}
            stats={data.stats}
            onSelectBook={(book) => setSelectedBook(book)}
            onOpenReader={(book, loan) => setReaderState({ book, loan })}
            onNavigateLoans={() => setActiveView('loans')}
          />
        )}

        {activeView === 'loans' && (
          <MyLoansView
            books={data.books}
            loans={userLoans}
            onOpenReader={(book, loan) => setReaderState({ book, loan })}
            onReturnLoan={handleReturnLoan}
            onExtendLoan={handleExtendLoan}
            onNavigateCatalog={() => setActiveView('catalog')}
          />
        )}

        {activeView === 'notifications' && (
          <NotificationsView
            notifications={userNotifications}
            books={data.books}
            loans={userLoans}
            onMarkRead={handleMarkRead}
            onOpenReader={(book, loan) => setReaderState({ book, loan })}
            onNavigateLoans={() => setActiveView('loans')}
          />
        )}

        {activeView === 'admin' && (
          <AdminDashboardView
            books={data.books}
            loans={data.loans}
            users={data.users}
            stats={data.stats}
            onUploadBook={handleUploadBook}
            onDeleteBook={handleDeleteBook}
            onSendReminder={handleSendReminder}
            onCheckAllOverdue={handleCheckAllOverdue}
            onSimulateOverdue={handleSimulateOverdue}
            onReturnLoan={handleReturnLoan}
            onOpenReader={(book) => setReaderState({ book })}
          />
        )}
      </main>

      <footer className="border-t border-stone-200 bg-white mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <p>Pustaka Aksara · Layanan Perpustakaan Digital & Ruang Baca PDF Daring</p>
          <p>
            Aktif sebagai <span className="font-medium text-stone-700">{data.currentUser.name}</span>{' '}
            ({data.currentUser.department})
          </p>
        </div>
      </footer>

      {selectedBook && (
        <BookDetailModal
          book={selectedBook}
          activeLoan={activeLoanForSelectedBook}
          isAdmin={data.currentUser.role === 'admin'}
          onClose={() => setSelectedBook(null)}
          onBorrow={handleBorrow}
          onOpenReader={(book, loan) => {
            setSelectedBook(null);
            setReaderState({ book, loan });
          }}
          onReturnLoan={handleReturnLoan}
        />
      )}

      {readerState && (
        <PdfReaderModal
          book={readerState.book}
          loan={readerState.loan}
          onClose={() => setReaderState(null)}
          onSaveProgress={handleSaveProgress}
          onReturnLoan={handleReturnLoan}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-stone-900 text-stone-50 text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 max-w-sm"
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-stone-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
