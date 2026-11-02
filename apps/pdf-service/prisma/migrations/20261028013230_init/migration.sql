-- CreateEnum
CREATE TYPE "ConversionStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "PdfConversion" (
    "id" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "status" "ConversionStatus" NOT NULL DEFAULT 'PENDING',
    "totalPages" INTEGER,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PdfConversion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PdfPage" (
    "id" TEXT NOT NULL,
    "pageNumber" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "conversionId" TEXT NOT NULL,

    CONSTRAINT "PdfPage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PdfConversion_status_idx" ON "PdfConversion"("status");

-- CreateIndex
CREATE INDEX "PdfConversion_createdAt_idx" ON "PdfConversion"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PdfPage_conversionId_pageNumber_key" ON "PdfPage"("conversionId", "pageNumber");

-- AddForeignKey
ALTER TABLE "PdfPage" ADD CONSTRAINT "PdfPage_conversionId_fkey" FOREIGN KEY ("conversionId") REFERENCES "PdfConversion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
