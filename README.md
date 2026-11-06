# manage-workspace

Backend NestJS theo kiến trúc microservice. Frontend nằm ở `../admin-fe`.

```
Trình duyệt ──HTTP──▶ gateway :8080 ──gRPC──▶ auth-service  :50051
                         │          ──gRPC──▶ image-service :50052
                         │          ──gRPC──▶ pdf-service   :50053 ──▶ Redis (BullMQ)
                         └─ /api/auth/* ─HTTP─▶ auth-service :6868 (better-auth)
```

| App | Cổng | Việc | Dữ liệu |
|---|---|---|---|
| gateway | 8080 (HTTP) | Cửa vào duy nhất: CORS, xác thực, phân quyền, REST → gRPC | - |
| auth-service | 50051 (gRPC), 6868 (HTTP nội bộ) | Đăng ký, đăng nhập, user (better-auth) | Postgres `auth_db` |
| image-service | 50052 (gRPC) | Job, shelf, product | Postgres `image_db` |
| pdf-service | 50053 (gRPC) | PDF sang ảnh (BullMQ) | Postgres `pdf_db`, Redis, `storage/` |

- Gateway lo phần bảo vệ: đăng nhập chưa (`AuthGuard`), đúng role không (`@Roles`).
- Gateway gửi `user-id`, `user-role` sang service qua gRPC metadata. Service chỉ lo nghiệp vụ.
- `/api/auth/*` là ngoại lệ: better-auth là HTTP, gateway chỉ chuyển tiếp.

## Phân chia theo team

| Team | Sở hữu | Chỉ giao tiếp với bên ngoài qua |
|---|---|---|
| Auth | `apps/auth-service`, `proto/auth.proto`, `auth_db` | `proto/auth.proto` + `/api/auth/*` |
| Image | `apps/image-service`, `proto/image.proto`, `image_db` | `proto/image.proto` |
| PDF | `apps/pdf-service`, `proto/pdf.proto`, `pdf_db`, Redis, `storage/` | `proto/pdf.proto` |
| Gateway | `apps/gateway` (mỗi service một thư mục: `auth/`, `image/`, `pdf/`) | Gọi các service qua proto của họ |

- Service không import code, không đọc database / Redis / file của service khác.
- Muốn dùng chức năng của team khác: gọi rpc trong file `.proto` của team đó.

## Chạy

```bash
pnpm install
docker compose up -d
pnpm db:migrate:auth
pnpm db:migrate:image
pnpm db:migrate:pdf
pnpm db:seed        # tuỳ chọn, xoá job cũ
pnpm dev            # chạy cả 4 app
```

Chạy riêng: `pnpm start:dev <tên-app>`.

## Lệnh

| Lệnh | Việc |
|---|---|
| `pnpm proto:gen` | Sinh code TS từ `proto/*.proto` (ts-proto) |
| `pnpm db:generate` | Sinh lại Prisma client |
| `pnpm db:studio:auth`, `db:studio:image`, `db:studio:pdf` | Xem dữ liệu |
| `pnpm build <tên-app>` | Build |

## Thêm một API mới

1. `proto/<service>.proto`: thêm `rpc` + `message`
2. `pnpm proto:gen`
3. Service: thêm hàm cùng tên (camelCase) vào controller có `@XxxServiceControllerMethods()` (TS báo lỗi nếu thiếu)
4. Gateway: thêm route REST, gọi `this.xxxService.tenRpc(request, metadata)` rồi trả thẳng kết quả (cần quyền thì thêm `@Roles([...])`). Gateway không đổi tên field hay xử lý dữ liệu: JSON trả cho FE có đúng các field của message trong proto.

## Ghi chú

- Tạo admin: đăng ký trên frontend, đổi cột `role` thành `admin` trong bảng `user` của `auth_db`.
- Database: `localhost:5435`, user/pass `postgres`.
- Service tin metadata từ gateway, nên khi deploy chỉ mở cổng gateway ra ngoài.
