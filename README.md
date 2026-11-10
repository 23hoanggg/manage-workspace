<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

## Description

Backend NestJS monorepo cho trang admin (frontend nằm ở `../admin-fe`).
Gồm 1 gateway HTTP và 3 service nói chuyện với nhau qua gRPC.

```
Browser ──HTTP──▶ gateway :8080 ──gRPC──▶ auth-service  :50051  (Postgres auth_db)
                                 ──gRPC──▶ image-service :50052  (Postgres image_db)
                                 ──gRPC──▶ pdf-service   :50053  (Postgres pdf_db, Redis, storage/)
                  /api/auth/* ──HTTP──▶ auth-service :6868 (better-auth)
```

| App | Việc |
|---|---|
| `gateway` | Cửa vào duy nhất: CORS, kiểm tra đăng nhập/role, REST → gRPC |
| `auth-service` | Đăng ký, đăng nhập, quản lý user (better-auth) |
| `image-service` | Job, shelf, product |
| `pdf-service` | Chuyển PDF thành ảnh JPEG (hàng đợi BullMQ) |

Cấu hình mỗi app nằm trong `apps/<tên-app>/.env`.

## Project setup

```bash
$ pnpm install
$ docker compose up -d        # Postgres (cổng 5435) + Redis (cổng 6379)

# tạo bảng cho từng database
$ pnpm db:migrate:auth
$ pnpm db:migrate:image
$ pnpm db:migrate:pdf

$ pnpm db:seed                # (tuỳ chọn) dữ liệu mẫu cho image-service
```

## Compile and run the project

```bash
# chạy cả 4 app (watch mode)
$ pnpm dev

# chạy riêng 1 app
$ pnpm start:dev gateway      # hoặc auth-service | image-service | pdf-service

# build + chạy production
$ pnpm build gateway
$ node dist/apps/gateway/main.js
```

## Database

```bash
$ pnpm db:generate            # sinh lại Prisma client sau khi sửa schema.prisma
$ pnpm db:migrate:<app>       # tạo + chạy migration (auth | image | pdf)
$ pnpm db:studio:<app>        # mở Prisma Studio để xem dữ liệu (auth | image | pdf)
```

- Postgres: `localhost:5435`, user/pass `postgres` / `postgres`
- Schema: `apps/<app>/prisma/schema.prisma`

## Other commands

```bash
$ pnpm proto:gen              # sinh code TS từ proto/*.proto (chạy sau khi sửa .proto)
$ pnpm lint                   # oxlint
$ pnpm format                 # prettier
```

## Notes

- **Tạo admin:** đăng ký trên frontend, rồi đổi cột `role` thành `admin` trong bảng `user` của `auth_db` (dùng `pnpm db:studio:auth`).
- **Thêm API mới:** thêm `rpc` vào `proto/<service>.proto` → `pnpm proto:gen` → viết hàm trong controller của service → thêm route trong `apps/gateway`.
- Ảnh PDF đã convert lưu ở `storage/pdf-images/`, file gốc ở `storage/uploads/`.
- Chỉ mở cổng gateway (8080) ra ngoài; các service tin thông tin user do gateway gửi sang.

## Resources

- [NestJS Documentation](https://docs.nestjs.com)
- [Prisma Documentation](https://www.prisma.io/docs)
- [better-auth Documentation](https://www.better-auth.com/docs)
