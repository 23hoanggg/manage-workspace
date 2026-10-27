// Cấu hình Prisma CLI (migrate, generate, seed) cho image-service.
// schema/migrations tính từ thư mục chứa file này; riêng lệnh seed chạy từ thư mục gốc repo.
import { config } from 'dotenv';
import { defineConfig, env } from 'prisma/config';

config({ path: new URL('.env', import.meta.url) });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx apps/image-service/prisma/seed.ts',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
