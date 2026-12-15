import { Injectable } from '@nestjs/common';
import {
  degrees,
  PDFDocument,
  type PDFPage,
  rgb,
  StandardFonts,
} from 'pdf-lib';

const RED = rgb(0.937, 0.267, 0.267);
const WHITE = rgb(1, 1, 1);
const FONT_SIZE = 15;

export interface AnnotateBox {
  coord: number[];
  pageId: number;
  label?: string;
}

interface PdfRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function toPdfRect(page: PDFPage, coord: number[]): PdfRect {
  // Khoảng cách từ box tới 4 cạnh của ảnh (0 -> 1)
  const [left, top, boxWidth, boxHeight] = coord;
  const right = 1 - left - boxWidth;
  const bottom = 1 - top - boxHeight;

  const { width: pageWidth, height: pageHeight } = page.getSize();
  const angle = page.getRotation().angle;

  if (angle === 90) {
    return {
      x: top * pageWidth,
      y: left * pageHeight,
      width: boxHeight * pageWidth,
      height: boxWidth * pageHeight,
    };
  }

  if (angle === 180) {
    return {
      x: right * pageWidth,
      y: top * pageHeight,
      width: boxWidth * pageWidth,
      height: boxHeight * pageHeight,
    };
  }

  if (angle === 270) {
    return {
      x: bottom * pageWidth,
      y: right * pageHeight,
      width: boxHeight * pageWidth,
      height: boxWidth * pageHeight,
    };
  }

  return {
    x: left * pageWidth,
    y: bottom * pageHeight,
    width: boxWidth * pageWidth,
    height: boxHeight * pageHeight,
  };
}

@Injectable()
export class PdfAnnotatorService {
  async drawBoxes(pdf: Buffer, boxes: AnnotateBox[]): Promise<Uint8Array> {
    const document = await PDFDocument.load(pdf);
    const font = await document.embedFont(StandardFonts.HelveticaBold);
    const pages = document.getPages();

    for (const box of boxes) {
      const page = pages[box.pageId];
      if (!page) continue;

      const rect = toPdfRect(page, box.coord);
      page.drawRectangle({
        ...rect,
        borderColor: RED,
        borderWidth: 1.5,
      });

      if (box.label) {
        const [left, top] = box.coord;
        const { x, y } = toPdfRect(page, [left, top, 0, 0]);
        const rotate = degrees(page.getRotation().angle);
        const textWidth = font.widthOfTextAtSize(box.label, FONT_SIZE);

        page.drawRectangle({
          x,
          y,
          width: textWidth,
          height: FONT_SIZE * 0.75,
          color: RED,
          borderColor: RED,
          borderWidth: 6,
          rotate,
        });

        page.drawText(box.label, {
          x,
          y,
          size: FONT_SIZE,
          font,
          color: WHITE,
          rotate,
        });
      }
    }

    return document.save();
  }
}
