import type {
  Box,
  Conversion,
  ConversionStatus,
  Detail,
} from '../../../../proto/generated/pdf.js';
import type {
  PdfConversion,
  PdfDetail,
  PdfPage,
  Prisma,
} from '../generated/prisma/client.js';

// box luu trong db (json)
interface StoredBox {
  coord: number[];
  page_id: number;
}

// null -> undefined
function nullToUndefined<T>(value: T | null): T | undefined {
  if (value === null) return undefined;
  return value;
}

// proto -> db (pageId -> page_id)
export function toStoredBoxes(boxes: Box[]): Prisma.InputJsonArray {
  return boxes.map((box) => ({ coord: box.coord, page_id: box.pageId }));
}

// db -> proto (page_id -> pageId)
export function toDetail(detail: PdfDetail): Detail {
  const storedBoxes = detail.boxes as unknown as StoredBox[];

  return {
    outputKey: detail.outputKey,
    overall: detail.overall,
    text: detail.text,
    boxes: storedBoxes.map((box) => ({
      coord: box.coord,
      pageId: box.page_id,
    })),
    isAdded: detail.isAdded,
  };
}

// db -> proto conversion
export function toConversion(
  row: PdfConversion,
  pages: PdfPage[] = [],
  details: PdfDetail[] = [],
): Conversion {
  return {
    id: row.id,
    originalName: row.originalName,
    status: row.status as ConversionStatus,
    totalPages: nullToUndefined(row.totalPages),
    error: nullToUndefined(row.error),
    createdById: nullToUndefined(row.createdById),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    pages: pages.map((page) => ({
      pageNumber: page.pageNumber,
      size: page.size,
    })),
    runpodJobStatus: row.runpodJobStatus,
    fileOverall: nullToUndefined(row.fileOverall),
    outputError: nullToUndefined(row.outputError),
    details: details.map(toDetail),
  };
}
