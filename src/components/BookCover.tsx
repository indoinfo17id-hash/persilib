import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import type { Book } from '../types.ts';

interface BookCoverProps {
  book: Book;
  className?: string;
}

export function BookCover({ book, className = '' }: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!book.coverUrl || imgFailed) {
    return (
      <div
        className={`relative flex flex-col justify-between p-5 bg-[#1C2A4A] text-stone-100 select-none overflow-hidden border border-stone-200 ${className}`}
      >
        <div className="flex items-center justify-between text-[10px] tracking-widest uppercase text-stone-300 font-sans">
          <span className="truncate">{book.category}</span>
          <span className="font-mono tabular-nums">{book.year}</span>
        </div>
        <div className="my-auto py-4 border-y border-stone-400/25">
          <p className="font-serif text-lg leading-snug font-medium text-stone-50 line-clamp-4">
            {book.title}
          </p>
        </div>
        <div className="flex items-center justify-between text-xs text-stone-300">
          <span className="truncate">{book.author}</span>
          <BookOpen className="w-3.5 h-3.5 shrink-0 text-stone-400" />
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-stone-100 border border-stone-200 ${className}`}>
      <img
        src={book.coverUrl}
        alt={`Sampul buku ${book.title} karya ${book.author}`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      />
    </div>
  );
}
