import { config } from 'dotenv';

// default: apps/pdf-service/.env
// other config: PDF_ENV_FILE=apps/pdf-service/.env.rustfs pnpm dev (rustfs, for demo)
config({ path: process.env.PDF_ENV_FILE ?? 'apps/pdf-service/.env' });
