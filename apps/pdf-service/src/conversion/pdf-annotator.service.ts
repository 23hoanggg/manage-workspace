import { Injectable } from '@nestjs/common';
import { PDFDocument, rgb } from 'pdf-lib';

const RED = rgb(0.937, 0.267, 0.267);

export interface AnnotateBox {
  coord: number[];
  pageId: number;
}

@Injectable()
export class PdfAnnotatorService {
  async drawBoxes(pdf: Buffer, boxes: AnnotateBox[]): Promise<Uint8Array> {
    const document = await PDFDocument.load(pdf);
    const pages = document.getPages();

    console.log('creator:', document.getCreator());
    console.log('so trang:', pages.length, 'so box:', boxes.length);

    pages.forEach((page, index) => {
      console.log(`trang ${index}:`, {
        rotation: page.getRotation().angle,
        size: page.getSize(),
        mediaBox: page.getMediaBox(),
        cropBox: page.getCropBox(),
      });
    });

    for (const box of boxes) {
      const page = pages[box.pageId];
      if (!page) {
        console.log("so trang: ",box.pageId);
        continue;
      }

      const { width, height } = page.getSize();
      const [left, top, boxWidth, boxHeight] = box.coord;

      const rect = {
        x: left * width,
        y: height - (top + boxHeight) * height,
        width: boxWidth * width,
        height: boxHeight * height,
      };

      console.log('box:', { pageId: box.pageId, coord: box.coord, rect });

      page.drawRectangle({
        ...rect,
        borderColor: RED,
        borderWidth: 1.5,
      });
    }

    return document.save();
  }
}
