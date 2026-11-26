import { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import type { Book, LibraryStats, Loan } from '../types.ts';
import { getLoanTimeInfo } from '../utils/format.ts';
import { BookCover } from './BookCover.tsx';

interface CatalogViewProps {
  books: Book[];
  userLoans: Loan[];
  stats: LibraryStats;
  onSelectBook: (book: Book) => void;
  onOpenReader: (book: Book, loan?: Loan) => void;
  onNavigateLoans: () => void;
}

export function CatalogView({
  books,
  userLoans,
  stats,
  onSelectBook,
  onOpenReader,
  onNavigateLoans,
}: CatalogViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(books.map((b) => b.category)));
    return ['Semua', ...unique];
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((book) => {
      const matchesCat =
        selectedCategory === 'Semua' || book.category === selectedCategory;
      const matchesSearch =
        !q ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.category.toLowerCase().includes(q) ||
        book.isbn.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [books, searchQuery, selectedCategory]);

  const activeLoanByBook = useMemo(() => {
    const map = new Map<string, Loan>();
    for (const loan of userLoans) {
      if (loan.status === 'active' || loan.status === 'overdue') {
        map.set(loan.bookId, loan);
      }
    }
    return map;
  }, [userLoans]);

  return (
    <div className="space-y-12">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-stone-200 rounded-2xl p-8 sm:p-10">
          <div className="space-y-5">
            <p className="text-xs font-medium uppercase tracking-widest text-stone-500">
              Koleksi Pustaka Digital · Akses Daring 24 Jam
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-semibold text-stone-900 leading-[1.15] text-balance">
              Perpustakaan digital untuk membaca dan meminjam buku dari mana saja.
            </h1>
            <p className="text-base text-stone-600 leading-relaxed max-w-xl">
              Telusuri monograf pilihan, pinjam eksemplar digital secara daring, dan baca
              dokumen PDF secara utuh langsung di dalam Ruang Baca aplikasi tanpa perlu
              mengunduh berkas terpisah.
            </p>
          </div>

          <div className="pt-8 mt-8 border-t border-stone-200 flex flex-wrap items-center gap-4">
            <a
              href="#katalog-koleksi"
              className="px-5 py-2.5 text-sm font-medium bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6B] transition-colors whitespace-nowrap"
            >
              Jelajahi Katalog
            </a>
            <button
              type="button"
              onClick={onNavigateLoans}
              className="px-5 py-2.5 text-sm font-medium border border-stone-300 text-stone-800 bg-white rounded-lg hover:bg-stone-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              Lihat Rak Pinjaman
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 min-h-[280px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-stone-200 bg-stone-100">
          <img
            src="/src/assets/images/hero_library_reading_1795675268376.jpg"
            alt="Ruang baca perpustakaan modern dengan rak buku kayu dan cahaya alami"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Full-width 4-Column Institutional Summary Strip */}
      <section
        aria-label="Ringkasan koleksi"
        className="grid grid-cols-2 lg:grid-cols-4 border border-stone-200 bg-white rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-stone-200"
      >
        <div className="p-5 sm:p-6">
          <p className="text-xs text-stone-500">Judul Koleksi PDF</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-stone-900 mt-1">
            {stats.totalBooks}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-stone-500">Total Lisensi Baca</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-stone-900 mt-1">
            {stats.totalCopies}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-stone-500">Sedang Dipinjam Daring</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-stone-900 mt-1">
            {stats.activeLoans}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-stone-500">Durasi Pinjam Standar</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-stone-900 mt-1">
            7–21 Hari
          </p>
        </div>
      </section>

      {/* Catalog Filter & Grid */}
      <section id="katalog-koleksi" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 pb-5">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900">
              Katalog Buku Digital
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Pilih buku untuk melihat sinopsis, meminjam daring, atau langsung membaca.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul, penulis, atau ISBN..."
              aria-label="Cari buku di katalog"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-stone-200 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
        </div>

        {/* Category Segmented Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-stone-900 text-white'
                    : 'bg-white border border-stone-200 text-stone-600 hover:text-stone-900 hover:border-stone-300'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {filteredBooks.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-xl p-12 text-center space-y-3">
            <p className="font-serif text-lg text-stone-900">
              Tidak ada buku yang cocok dengan pencarian Anda.
            </p>
            <p className="text-sm text-stone-500">
              Coba kata kunci lain atau pilih kategori &ldquo;Semua&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('Semua');
              }}
              className="px-4 py-2 text-xs font-medium bg-stone-900 text-white rounded-lg cursor-pointer"
            >
              Atur Ulang Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredBooks.map((book) => {
              const activeLoan = activeLoanByBook.get(book.id);
              const loanInfo = activeLoan ? getLoanTimeInfo(activeLoan.dueAt) : null;

              return (
                <article
                  key={book.id}
                  className="group bg-white border border-stone-200 rounded-xl p-5 flex flex-col justify-between transition-colors hover:border-stone-300"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectBook(book)}
                      className="block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E3A8A] rounded-lg"
                    >
                      <BookCover book={book} className="aspect-[3/4] w-full rounded-lg" />
                    </button>

                    <div className="mt-4 space-y-2">
                      <p className="text-xs text-stone-500 truncate">
                        {book.category} · {book.year} ·{' '}
                        <span className="font-mono tabular-nums">{book.pages} hlm</span>
                      </p>

                      <button
                        type="button"
                        onClick={() => onSelectBook(book)}
                        className="text-left block w-full cursor-pointer"
                      >
                        <h3 className="font-serif text-xl font-semibold text-stone-900 leading-snug group-hover:text-[#1E3A8A] transition-colors line-clamp-2">
                          {book.title}
                        </h3>
                      </button>

                      <p className="text-sm text-stone-600">{book.author}</p>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between gap-3">
                    <div className="text-xs min-w-0">
                      {activeLoan ? (
                        <span
                          className={`font-medium truncate block ${
                            loanInfo?.isOverdue ? 'text-red-700' : 'text-emerald-800'
                          }`}
                        >
                          {loanInfo?.isOverdue
                            ? loanInfo.label
                            : `Dipinjam · ${loanInfo?.label}`}
                        </span>
                      ) : (
                        <span className="text-stone-500 font-mono tabular-nums">
                          {book.availableCopies}/{book.totalCopies} tersedia
                        </span>
                      )}
                    </div>

                    {activeLoan ? (
                      <button
                        type="button"
                        onClick={() => onOpenReader(book, activeLoan)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        Baca PDF
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectBook(book)}
                        className="px-4 py-2 text-xs font-medium border border-stone-300 text-stone-900 bg-white rounded-lg hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {book.availableCopies > 0 ? 'Pinjam Buku' : 'Detail'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
