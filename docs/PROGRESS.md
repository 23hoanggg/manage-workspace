# Tiến độ dự án

## ĐIỂM KHÔI PHỤC

- **Đang làm:** không có việc dở. Nhánh `feat/pdf-s3-storage` đã xong phần chuyển lưu file PDF sang S3 (dev: RustFS), chưa push / chưa merge.
- **Đã xong:**
  - RustFS trong `docker-compose.yml` (S3 API `:9000`, giao diện `http://localhost:9001/rustfs/console/`), bucket `manage-pdf`.
  - `apps/pdf-service/src/s3.service.ts` + test tích hợp `s3.service.spec.ts` (4/4 pass).
  - DB: `PdfConversion.filePath → fileKey`, `PdfPage.url → key` (migration `20261112100000_s3_object_keys`, RENAME, không mất dữ liệu).
  - pdf-service: upload PDF gốc lên S3, processor tải từ S3 + upload ảnh trang, xoá theo prefix `pdf/<id>/`.
  - proto: `GetPageImage` → `GetPageImageUrl` (trả presigned URL); gateway `GET /pdf/:id/pages/:n` redirect 302 tới URL đó. FE không cần sửa.
  - Đã test qua gateway: upload → COMPLETED 173 trang, redirect ảnh 200, chưa đăng nhập 401, trang không có 404, chạy lại job không sinh thêm object, xoá → 0 object, PDF hỏng → FAILED.
- **Việc dở (từ review độc lập):** sửa `PdfService.create()` (làm lần lượt từng file: upload → DB → queue, DB lỗi thì xoá file S3) và `remove()` (xoá S3 trước, DB sau). Bản sửa đã viết nhưng bị ghi đè khi chủ dự án lưu `pdf.service.ts` từ editor lúc 09:40 — cần chủ dự án xác nhận rồi áp lại. `s3.service.ts` đã có kiểm tra `Errors` của DeleteObjects + báo lỗi thiếu `S3_BUCKET`.
- **Bước tiếp theo:**
  1. Khi tài khoản AWS kích hoạt: tạo IAM user + policy chỉ cho bucket, đổi `apps/pdf-service/.env` sang S3 thật, chạy `pnpm test` + upload thử.
  2. Quyết định với 15 conversion cũ (file vẫn nằm ở `storage/` trên máy, ảnh không còn xem được qua API mới): xoá, hoặc viết script chuyển lên S3.
- **Ghi chú:**
  - Khi có AWS: sửa `apps/pdf-service/.env` (bỏ `S3_ENDPOINT`, điền region/bucket/key thật).
