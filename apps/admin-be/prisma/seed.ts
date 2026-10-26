import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not set');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const IMAGE_FILE = 'IMG_6392.jpeg';
const IMAGE_WIDTH = 4284;
const IMAGE_HEIGHT = 5712;

type AiItem = {
  bboxes: number[];
  id: string;
  name: string;
  shelf_digit: string;
};

function loadAiItems(): AiItem[] {
  const file = path.join(process.cwd(), 'prisma', 'mock.json');
  return JSON.parse(fs.readFileSync(file, 'utf-8')).results;
}

async function main() {
  await prisma.job.deleteMany();

  const items = loadAiItems();

  const job = await prisma.job.create({
    data: {
      name: 'Shelf inspection 001',
      description: 'Kiểm tra tọa độ sản phẩm trên kệ.',
      shelves: {
        create: {
          name: 'Shelf 001',
          images: {
            create: {
              storageKey: IMAGE_FILE,
              mimeType: 'image/jpeg',
              width: IMAGE_WIDTH,
              height: IMAGE_HEIGHT,
              items: {
                create: items.map((item) => ({
                  name: item.name,
                  shelfDigit: item.shelf_digit,
                  productId: item.id,
                  bbox: item.bboxes,
                })),
              },
            },
          },
        },
      },
    },
  });
  console.log(`Created: ${job.name} (${job.id}) with ${items.length} items`);

  for (const data of [
    {
      name: 'Shelf inspection 002',
      description: 'Xác minh bounding box của sản phẩm.',
    },
    {
      name: 'Shelf inspection 003',
      description: 'Kiểm tra dữ liệu hình ảnh.',
    },
  ]) {
    const created = await prisma.job.create({ data });
    console.log(`Created: ${created.name} (${created.id})`);
  }
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
