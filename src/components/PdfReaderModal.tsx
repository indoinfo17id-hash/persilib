import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Book, Loan } from '../types.ts';
import { getLoanTimeInfo } from '../utils/format.ts';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type ReaderTheme = 'paper' | 'light' | 'dark';

interface PdfReaderModalProps {
  book: Book;
  loan?: Loan;
  onClose: () => void;
  onSaveProgress: (loanId: string, page: number) => void;
  onReturnLoan?: (loanId: string) => Promise<void>;
}

export function PdfReaderModal({
  book,
  loan,
  onClose,
  onSaveProgress,
  onReturnLoan,
}: PdfReaderModalProps) {
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(book.pages || 1);
  const [currentPage, setCurrentPage] = useState<number>(loan?.lastPageRead || 1);
  const [scale, setScale] = useState<number>(1.25);
  const [theme, setTheme] = useState<ReaderTheme>('paper');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  const loanInfo = loan ? getLoanTimeInfo(loan.dueAt) : null;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const loadingTask = pdfjsLib.getDocument({
      url: `/api/books/${book.id}/pdf`,
    });
    loadingTask.promise
      .then((doc) => {
        if (cancelled) return;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setCurrentPage((prev) => Math.min(Math.max(1, prev), doc.numPages));
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? `Gagal memuat dokumen PDF: ${err.message}`
            : 'Dokumen PDF tidak dapat dimuat.'
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
      loadingTask.destroy().catch(() => {});
    };
  }, [book.id]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    let cancelled = false;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (renderTaskRef.current) {
      renderTaskRef.current.cancel();
    }

    pdfDoc
      .getPage(currentPage)
      .then((page) => {
        if (cancelled) return;
        const dpr = window.devicePixelRatio || 1;
        const viewport = page.getViewport({ scale });

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const task = page.render({
          canvasContext: ctx,
          viewport,
          canvas,
        });
        renderTaskRef.current = task;
        return task.promise;
      })
      .catch(() => {
        // Ignore cancelled render task errors when switching pages quickly
      });

    if (loan) {
      onSaveProgress(loan.id, currentPage);
    }

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }
    };
  }, [pdfDoc, currentPage, scale, loan, onSaveProgress]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'ArrowRight') {
        setCurrentPage((p) => Math.min(numPages, p + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentPage((p) => Math.max(1, p - 1));
      } else if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [numPages, onClose]);

  function toggleFullscreen() {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }

  const backdropClass =
    theme === 'dark'
      ? 'bg-stone-950 text-stone-100'
      : theme === 'paper'
      ? 'bg-[#EAE5DC] text-stone-900'
      : 'bg-stone-100 text-stone-900';

  const barClass =
    theme === 'dark'
      ? 'bg-stone-900 border-stone-800 text-stone-100'
      : 'bg-[#FAF9F6] border-stone-200 text-stone-900';

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-50 flex flex-col ${backdropClass}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Ruang Baca: ${book.title}`}
    >
      {/* Top Reader Toolbar */}
      <div className={`h-14 px-4 sm:px-6 border-b flex items-center justify-between gap-4 shrink-0 ${barClass}`}>
        <div className="min-w-0 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300/60 hover:bg-stone-200/40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Tutup
          </button>
          <div className="min-w-0">
            <h2 className="font-serif text-sm sm:text-base font-semibold truncate">
              {book.title}
            </h2>
          </div>
        </div>

        {/* Page & Zoom Controls */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              aria-label="Halaman sebelumnya"
              className="p-1.5 rounded-md hover:bg-stone-200/50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono tabular-nums px-2 whitespace-nowrap">
              Hal. {currentPage} / {numPages}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
              disabled={currentPage >= numPages}
              aria-label="Halaman berikutnya"
              className="p-1.5 rounded-md hover:bg-stone-200/50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-1 border-l border-stone-300/50 pl-3">
            <button
              type="button"
              onClick={() => setScale((s) => Math.max(0.7, Number((s - 0.15).toFixed(2))))}
              aria-label="Perkecil"
              className="p-1.5 rounded-md hover:bg-stone-200/50 cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono tabular-nums w-12 text-center">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
              aria-label="Perbesar"
              className="p-1.5 rounded-md hover:bg-stone-200/50 cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          <div className="hidden md:flex items-center gap-1 p-0.5 rounded-lg border border-stone-300/60">
            {([
              { id: 'paper', label: 'Kertas' },
              { id: 'light', label: 'Terang' },
              { id: 'dark', label: 'Gelap' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                  theme === t.id
                    ? 'bg-[#1E3A8A] text-white'
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Layar penuh"
            className="hidden sm:inline-flex p-1.5 rounded-md hover:bg-stone-200/50 cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Overdue Warning Bar inside Reader */}
      {loan && loanInfo?.isOverdue && (
        <div className="bg-red-700 text-white px-4 sm:px-6 py-2 text-xs flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Pengingat Pengembalian: Masa pinjam buku ini telah{' '}
              <strong>{loanInfo.label}</strong>. Harap segera kembalikan setelah selesai
              membaca.
            </span>
          </div>
          {onReturnLoan && (
            <button
              type="button"
              onClick={async () => {
                await onReturnLoan(loan.id);
                onClose();
              }}
              className="px-3 py-1 bg-white text-red-800 font-semibold rounded-md hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              Kembalikan Sekarang
            </button>
          )}
        </div>
      )}

      {/* Progress Strip */}
      <div className="h-1 bg-stone-300/40 w-full shrink-0">
        <div
          className="h-full bg-[#1E3A8A] transition-all duration-200"
          style={{ width: `${Math.round((currentPage / Math.max(1, numPages)) * 100)}%` }}
        />
      </div>

      {/* PDF Canvas Viewport */}
      <div className="flex-1 overflow-auto p-4 sm:p-8 flex justify-center items-start">
        {loading ? (
          <div className="my-auto text-center space-y-3">
            <div className="w-8 h-8 border-2 border-[#1E3A8A] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm opacity-75">Menyiapkan halaman PDF...</p>
          </div>
        ) : error ? (
          <div className="my-auto max-w-md p-6 bg-white text-stone-900 border border-red-200 rounded-xl text-center space-y-2">
            <p className="font-semibold text-red-700">Gagal Membuka Dokumen</p>
            <p className="text-xs text-stone-600">{error}</p>
          </div>
        ) : (
          <div
            className={`shadow-xl border border-stone-300/60 bg-white transition-all ${
              theme === 'dark' ? 'invert-[0.9] hue-rotate-180' : ''
            }`}
          >
            <canvas ref={canvasRef} className="block max-w-full h-auto" />
          </div>
        )}
      </div>
    </div>
  );
}
