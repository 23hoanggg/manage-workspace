import type {
  Conversion,
  ConversionStatus,
} from '../../../../proto/generated/pdf.js';
import type { PdfConversion, PdfPage } from '../generated/prisma/client.js';

// DB → message Conversion trong proto
export function toConversion(
  row: PdfConversion,
  pages: PdfPage[] = [],
): Conversion {
  return {
    id: row.id,
    originalName: row.originalName,
    status: row.status as ConversionStatus,
    totalPages: row.totalPages ?? undefined,
    error: row.error ?? undefined,
    createdById: row.createdById ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    pages: pages.map((page) => ({
      pageNumber: page.pageNumber,
      size: page.size,
    })),
  };
}
