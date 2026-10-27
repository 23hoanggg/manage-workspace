# manage-workspace

Backend NestJS gồm 3 service. Frontend nằm ở `../admin-fe`.

| Service | Cổng | Việc | Dữ liệu |
|---|---|---|---|
| auth-service | 6868 | Đăng ký, đăng nhập, quản lý user | Postgres `auth_db` |
| image-service | 6869 | Job, shelf, product, khoanh vùng ảnh | Postgres `image_db` |
| pdf-service | 3001 | PDF sang ảnh (BullMQ) | Redis |

image-service kiểm tra đăng nhập bằng cách gửi cookie sang auth-service, nên cần chạy auth-service trước.

## Chạy

```bash
pnpm install
docker compose up -d
pnpm db:migrate:auth
pnpm db:migrate:image
pnpm db:seed        # tuỳ chọn, xoá job cũ
pnpm dev            # chạy cả 3 service
```

Chạy riêng: `pnpm start:dev <tên-service>`.

## Lệnh

| Lệnh | Việc |
|---|---|
| `pnpm db:generate` | Sinh lại Prisma client |
| `pnpm db:studio:auth`, `pnpm db:studio:image` | Xem dữ liệu |
| `pnpm build <tên-service>` | Build |
| `pnpm test` | Test |

## Ghi chú

- Tạo admin: đăng ký trên frontend, đổi cột `role` thành `admin` trong bảng `user` của `auth_db`.
- Database: `localhost:5435`, user/pass `postgres`.
- Bull Board: http://localhost:3001/admin/queues
