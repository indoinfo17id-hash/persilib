import fs from 'fs';
import path from 'path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface SeedPdfSpec {
  filename: string;
  title: string;
  author: string;
  category: string;
  year: number;
  isbn: string;
  chapters: Array<{
    heading: string;
    paragraphs: string[];
  }>;
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines;
}

export async function ensureSeedPdfExists(
  uploadsDir: string,
  spec: SeedPdfSpec
): Promise<{ pages: number; fileSizeBytes: number }> {
  const targetPath = path.join(uploadsDir, spec.filename);
  if (fs.existsSync(targetPath)) {
    const existingBytes = fs.readFileSync(targetPath);
    const existingDoc = await PDFDocument.load(existingBytes);
    return {
      pages: existingDoc.getPageCount(),
      fileSizeBytes: existingBytes.byteLength,
    };
  }

  const pdfDoc = await PDFDocument.create();
  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const serifRegular = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const sansRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Page 1: Cover / Title Page
  const coverPage = pdfDoc.addPage([595, 842]);
  coverPage.drawRectangle({
    x: 0,
    y: 0,
    width: 595,
    height: 842,
    color: rgb(0.98, 0.975, 0.96),
  });
  coverPage.drawRectangle({
    x: 56,
    y: 56,
    width: 483,
    height: 730,
    borderColor: rgb(0.82, 0.8, 0.76),
    borderWidth: 1,
  });

  coverPage.drawText('KOLEKSI DIGITAL PUSTAKA AKSARA', {
    x: 84,
    y: 720,
    size: 10,
    font: sansBold,
    color: rgb(0.12, 0.23, 0.54),
  });

  coverPage.drawText(spec.category.toUpperCase(), {
    x: 84,
    y: 695,
    size: 9,
    font: sansRegular,
    color: rgb(0.45, 0.43, 0.4),
  });

  const titleLines = wrapText(spec.title, 34);
  let titleY = 580;
  for (const line of titleLines) {
    coverPage.drawText(line, {
      x: 84,
      y: titleY,
      size: 26,
      font: serifBold,
      color: rgb(0.11, 0.1, 0.09),
    });
    titleY -= 36;
  }

  coverPage.drawLine({
    start: { x: 84, y: titleY - 10 },
    end: { x: 220, y: titleY - 10 },
    thickness: 1.5,
    color: rgb(0.12, 0.23, 0.54),
  });

  coverPage.drawText('Penulis: ' + spec.author, {
    x: 84,
    y: titleY - 44,
    size: 14,
    font: serifRegular,
    color: rgb(0.25, 0.23, 0.21),
  });

  coverPage.drawText(`ISBN ${spec.isbn}  |  Terbit ${spec.year}`, {
    x: 84,
    y: 120,
    size: 10,
    font: sansRegular,
    color: rgb(0.42, 0.4, 0.37),
  });

  coverPage.drawText('Edisi Baca Daring Resmi - Hanya untuk Peminjaman Terdaftar', {
    x: 84,
    y: 98,
    size: 9,
    font: sansRegular,
    color: rgb(0.55, 0.52, 0.48),
  });

  // Page 2: Table of Contents
  const tocPage = pdfDoc.addPage([595, 842]);
  tocPage.drawRectangle({
    x: 0,
    y: 0,
    width: 595,
    height: 842,
    color: rgb(0.995, 0.992, 0.985),
  });
  tocPage.drawText('DAFTAR ISI', {
    x: 72,
    y: 745,
    size: 11,
    font: sansBold,
    color: rgb(0.12, 0.23, 0.54),
  });
  tocPage.drawLine({
    start: { x: 72, y: 734 },
    end: { x: 523, y: 734 },
    thickness: 0.75,
    color: rgb(0.84, 0.82, 0.78),
  });

  let tocY = 696;
  spec.chapters.forEach((chapter, idx) => {
    tocPage.drawText(`${String(idx + 1).padStart(2, '0')}.  ${chapter.heading}`, {
      x: 72,
      y: tocY,
      size: 12,
      font: serifRegular,
      color: rgb(0.14, 0.13, 0.12),
    });
    tocPage.drawText(`Hal. ${idx + 3}`, {
      x: 485,
      y: tocY,
      size: 10,
      font: sansRegular,
      color: rgb(0.45, 0.43, 0.4),
    });
    tocY -= 32;
  });

  tocPage.drawText('2', {
    x: 294,
    y: 44,
    size: 10,
    font: sansRegular,
    color: rgb(0.5, 0.48, 0.45),
  });

  // Content Pages (1 page per chapter)
  spec.chapters.forEach((chapter, idx) => {
    const page = pdfDoc.addPage([595, 842]);
    page.drawRectangle({
      x: 0,
      y: 0,
      width: 595,
      height: 842,
      color: rgb(0.995, 0.992, 0.985),
    });

    page.drawText(spec.title, {
      x: 72,
      y: 785,
      size: 9,
      font: sansRegular,
      color: rgb(0.52, 0.5, 0.47),
    });

    page.drawText(`BAGIAN ${idx + 1}`, {
      x: 72,
      y: 732,
      size: 10,
      font: sansBold,
      color: rgb(0.12, 0.23, 0.54),
    });

    const headingLines = wrapText(chapter.heading, 42);
    let y = 702;
    for (const hLine of headingLines) {
      page.drawText(hLine, {
        x: 72,
        y,
        size: 20,
        font: serifBold,
        color: rgb(0.11, 0.1, 0.09),
      });
      y -= 28;
    }

    page.drawLine({
      start: { x: 72, y: y - 4 },
      end: { x: 523, y: y - 4 },
      thickness: 0.75,
      color: rgb(0.85, 0.83, 0.8),
    });

    y -= 34;

    for (const para of chapter.paragraphs) {
      const lines = wrapText(para, 72);
      for (const line of lines) {
        if (y < 90) break;
        page.drawText(line, {
          x: 72,
          y,
          size: 11.5,
          font: serifRegular,
          color: rgb(0.18, 0.17, 0.16),
        });
        y -= 19;
      }
      y -= 14;
    }

    page.drawText(String(idx + 3), {
      x: 294,
      y: 44,
      size: 10,
      font: sansRegular,
      color: rgb(0.5, 0.48, 0.45),
    });
  });

  const pdfBytes = await pdfDoc.save();
  fs.writeFileSync(targetPath, pdfBytes);

  return {
    pages: pdfDoc.getPageCount(),
    fileSizeBytes: pdfBytes.byteLength,
  };
}
