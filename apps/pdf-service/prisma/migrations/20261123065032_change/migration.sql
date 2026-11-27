/*
  Warnings:

  - You are about to drop the `PdfBox` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `boxes` to the `PdfDetail` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "PdfBox" DROP CONSTRAINT "PdfBox_detailId_fkey";

-- AlterTable
ALTER TABLE "PdfDetail" ADD COLUMN     "boxes" JSONB NOT NULL;

-- DropTable
DROP TABLE "PdfBox";
