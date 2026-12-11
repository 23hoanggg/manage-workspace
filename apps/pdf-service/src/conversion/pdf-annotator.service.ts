import { Injectable } from '@nestjs/common';
import { PDFDocument, type PDFPage, rgb } from 'pdf-lib';

const RED = rgb(0.937, 0.267, 0.267);

export interface AnnotateBox {
  coord: number[];
  pageId: number;
}

interface PdfRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function toPdfRect(page: PDFPage, coord: number[]): PdfRect {
  // Khoảng cách từ box tới 4 cạnh (0-1)
  const [left, top, boxWidth, boxHeight] = coord;
  const right = 1 - left - boxWidth;
  const bottom = 1 - top - boxHeight;

  const { width: pageWidth, height: pageHeight } = page.getSize();
  console.log('page width: ', pageWidth);
  console.log('page height: ', pageHeight);
  const angle = page.getRotation().angle;
  console.log('angle: ', angle);

  let rect: PdfRect;

  if (angle === 90) {
    rect = {
      x: top * pageWidth,
      y: left * pageHeight,
      width: boxHeight * pageWidth,
      height: boxWidth * pageHeight,
    };
  } else if (angle === 180) {
    rect = {
      x: right * pageWidth,
      y: top * pageHeight,
      width: boxWidth * pageWidth,
      height: boxHeight * pageHeight,
    };
  } else if (angle === 270 || angle === -90) {
    rect = {
      x: bottom * pageWidth,
      y: right * pageHeight,
      width: boxHeight * pageWidth,
      height: boxWidth * pageHeight,
    };
  } else {
    rect = {
      x: left * pageWidth,
      y: bottom * pageHeight,
      width: boxWidth * pageWidth,
      height: boxHeight * pageHeight,
    };
  }

  console.log('[PdfAnnotator]', {
    inputCoord: { left, top, boxWidth, boxHeight, right, bottom },
    pageInfo: { pageWidth, pageHeight, angle },
    outputRect: rect,
  });

  return rect;
}

@Injectable()
export class PdfAnnotatorService {
  async drawBoxes(pdf: Buffer, boxes: AnnotateBox[]): Promise<Uint8Array> {
    const document = await PDFDocument.load(pdf);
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
    }

    return document.save();
  }
}
