# manage-workspace

Backend NestJS gồm 3 service. Frontend nằm ở `../admin-fe`.

| Service | Cổng | Việc | Dữ liệu |
|---|---|---|---|
| auth-service | 6868 (HTTP), 50051 (gRPC) | Đăng ký, đăng nhập, quản lý user | Postgres `auth_db` |
| image-service | 6869 | Job, shelf, product, khoanh vùng ảnh | Postgres `image_db` |
| pdf-service | 3001 | PDF sang ảnh (BullMQ) | Postgres `pdf_db` + Redis (queue) |

image-service kiểm tra đăng nhập bằng cách gọi gRPC `ValidateSession` sang auth-service (hợp đồng ở `apps/proto/auth.proto`), nên cần chạy auth-service trước.

## Chạy

```bash
pnpm install
docker compose up -d
pnpm db:migrate:auth
pnpm db:migrate:image
pnpm db:migrate:pdf
pnpm db:seed        # tuỳ chọn, xoá job cũ
pnpm dev            # chạy cả 3 service
```

Chạy riêng: `pnpm start:dev <tên-service>`.

## Lệnh

| Lệnh | Việc |
|---|---|
| `pnpm db:generate` | Sinh lại Prisma client |
| `pnpm proto:gen` | Sinh code TS từ `apps/proto/*.proto` (ts-proto) |
| `pnpm db:studio:auth`, `db:studio:image`, `db:studio:pdf` | Xem dữ liệu |
| `pnpm build <tên-service>` | Build |
| `pnpm test` | Test |

## gRPC

Hợp đồng ở `apps/proto/*.proto`. Code TS sinh ra ở `apps/proto/generated/` bằng ts-proto (không sửa tay).

Thêm một rpc mới:

1. Thêm `rpc` + `message` vào file `.proto`
2. `pnpm proto:gen`
3. Server: thêm hàm cùng tên (camelCase) vào controller có `@XxxServiceControllerMethods()` (TS báo lỗi nếu thiếu)
4. Client: gọi `this.authService.tenRpc(...)`

## Ghi chú

- Tạo admin: đăng ký trên frontend, đổi cột `role` thành `admin` trong bảng `user` của `auth_db`.
- Database: `localhost:5435`, user/pass `postgres`.
- Bull Board: http://localhost:3001/admin/queues
