# Tiến độ dự án

## ĐIỂM KHÔI PHỤC

- **Đang làm:** chuyển nơi lưu file của pdf-service từ thư mục `storage/` sang S3 (dev dùng RustFS) — nhánh `feat/pdf-s3-storage`.
- **Đã xong:**
  - RustFS trong `docker-compose.yml` (S3 API `:9000`, giao diện `http://localhost:9001/rustfs/console/`), bucket `manage-pdf`.
  - `apps/pdf-service/src/s3.service.ts` (upload, download, getUrl, deleteFolder) + test tích hợp `s3.service.spec.ts` (4/4 pass).
- **Việc dở / bước tiếp theo:**
  1. Đổi cột DB `PdfConversion.filePath → fileKey`, `PdfPage.url → key` (RENAME, không mất dữ liệu).
  2. pdf-service dùng S3Service: upload PDF gốc, processor tải từ S3 + upload ảnh trang, xoá theo prefix.
  3. `GetPageImage` trả presigned URL; gateway redirect tới URL đó (FE không cần sửa).
  4. Test cả luồng qua gateway.
- **Ghi chú:**
  - Key S3 theo dạng `pdf/<conversionId>/original.pdf`, `pdf/<conversionId>/pages/page-N.jpg`.
  - Khi có AWS: sửa `apps/pdf-service/.env` (bỏ `S3_ENDPOINT`, điền region/bucket/key thật).
