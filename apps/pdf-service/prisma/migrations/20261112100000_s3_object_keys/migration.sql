-- Lưu file trên S3: DB chỉ giữ key của object (không lưu đường dẫn máy hay URL)
ALTER TABLE "PdfConversion" RENAME COLUMN "filePath" TO "fileKey";
ALTER TABLE "PdfPage" RENAME COLUMN "url" TO "key";
