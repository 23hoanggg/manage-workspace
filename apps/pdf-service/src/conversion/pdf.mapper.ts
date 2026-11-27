import type {
  Conversion,
  ConversionStatus,
} from '../../../../proto/generated/pdf.js';
import type {
  PdfConversion,
  PdfDetail,
  PdfPage,
} from '../generated/prisma/client.js';

// DB → message Conversion trong proto
export function toConversion(
  row: PdfConversion,
  pages: PdfPage[] = [],
  details?: PdfDetail[],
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
    runpodJobStatus: row.runpodJobStatus,
    fileOverall: row.fileOverall ?? undefined,
    outputError: row.outputError ?? undefined,
    detailsJson: details ? JSON.stringify(details) : undefined,
  };
}
