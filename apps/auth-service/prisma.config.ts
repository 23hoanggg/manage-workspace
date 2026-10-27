// Cấu hình Prisma CLI (migrate, generate, seed) cho auth-service.
// Các đường dẫn tính từ thư mục chứa file này.
import { config } from 'dotenv';
import { defineConfig, env } from 'prisma/config';

config({ path: new URL('.env', import.meta.url) });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
