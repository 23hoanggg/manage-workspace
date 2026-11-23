-- CreateEnum
CREATE TYPE "RunpodJobStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- AlterTable
ALTER TABLE "PdfConversion" ADD COLUMN     "fileOverall" TEXT,
ADD COLUMN     "outputError" TEXT,
ADD COLUMN     "outputResult" JSONB,
ADD COLUMN     "runpodJobId" TEXT,
ADD COLUMN     "runpodJobStatus" "RunpodJobStatus" NOT NULL DEFAULT 'PENDING';

-- CreateTable
CREATE TABLE "PdfDetail" (
    "id" TEXT NOT NULL,
    "outputKey" TEXT NOT NULL,
    "overall" TEXT NOT NULL,
    "text" TEXT[],
    "conversionId" TEXT NOT NULL,

    CONSTRAINT "PdfDetail_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PdfBox" (
    "id" TEXT NOT NULL,
    "pageId" INTEGER NOT NULL,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "width" DOUBLE PRECISION NOT NULL,
    "height" DOUBLE PRECISION NOT NULL,
    "detailId" TEXT NOT NULL,

    CONSTRAINT "PdfBox_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PdfDetail_conversionId_outputKey_key" ON "PdfDetail"("conversionId", "outputKey");

-- CreateIndex
CREATE INDEX "PdfBox_detailId_idx" ON "PdfBox"("detailId");

-- AddForeignKey
ALTER TABLE "PdfDetail" ADD CONSTRAINT "PdfDetail_conversionId_fkey" FOREIGN KEY ("conversionId") REFERENCES "PdfConversion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PdfBox" ADD CONSTRAINT "PdfBox_detailId_fkey" FOREIGN KEY ("detailId") REFERENCES "PdfDetail"("id") ON DELETE CASCADE ON UPDATE CASCADE;
