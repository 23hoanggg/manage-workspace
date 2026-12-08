import { config } from 'dotenv';

config({ path: process.env.PDF_ENV_FILE ?? 'apps/pdf-service/.env' });
