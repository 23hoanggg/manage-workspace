// Test tích hợp: chạy thật với S3 trong .env (RustFS khi dev).
// Cần chạy trước: docker compose up -d rustfs (và đã tạo bucket S3_BUCKET)
import './env.js';
import { randomUUID } from 'node:crypto';
import { S3Service } from './s3.service.js';

describe('S3Service', () => {
  const s3 = new S3Service();
  const prefix = `test/${randomUUID()}/`;
  const key = `${prefix}hello.txt`;
  const content = new TextEncoder().encode('hello s3');

  afterAll(() => s3.deleteFolder(prefix));

  it('upload rồi download ra đúng nội dung', async () => {
    await s3.upload(key, content, 'text/plain');
    const downloaded = await s3.download(key);
    expect(downloaded.toString()).toBe('hello s3');
  });

  it('presigned URL mở được bằng fetch thường (không cần key)', async () => {
    const url = await s3.getUrl(key, 60);
    const response = await fetch(url);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('hello s3');
  });

  it('link không có chữ ký thì bị từ chối (bucket private)', async () => {
    const url = (await s3.getUrl(key, 60)).split('?')[0];
    const response = await fetch(url);
    expect(response.status).toBe(403);
  });

  it('deleteFolder xoá hết file trong prefix', async () => {
    await s3.upload(`${prefix}a/1.txt`, content, 'text/plain');
    await s3.upload(`${prefix}a/2.txt`, content, 'text/plain');
    await s3.deleteFolder(`${prefix}a/`);
    await expect(s3.download(`${prefix}a/1.txt`)).rejects.toThrow();
  });
});
