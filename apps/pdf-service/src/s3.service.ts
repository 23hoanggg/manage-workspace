import { Injectable } from '@nestjs/common';
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

// Làm việc với S3 (AWS S3 thật hoặc RustFS khi dev). Cấu hình đọc từ .env:
// - AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY: SDK tự đọc (tên chuẩn của AWS)
// - S3_ENDPOINT: chỉ có khi dùng RustFS; không có → gọi AWS S3 thật
// - S3_BUCKET: tên bucket
function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`); // báo lỗi ngay khi khởi động
  return value;
}

@Injectable()
export class S3Service {
  private readonly bucket = requireEnv('S3_BUCKET');
  private readonly client = new S3Client({
    endpoint: process.env.S3_ENDPOINT,
    // RustFS cần địa chỉ dạng localhost:9000/<bucket>/<key>
    forcePathStyle: Boolean(process.env.S3_ENDPOINT),
  });

  async upload(key: string, body: Uint8Array, contentType: string) {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }

  async download(key: string): Promise<Buffer> {
    const object = await this.client.send(
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
    );
    return Buffer.from(await object.Body!.transformToByteArray());
  }

  // Link tạm thời để xem/tải 1 file (mặc định hết hạn sau 15 phút)
  getUrl(key: string, expiresInSeconds = 15 * 60) {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn: expiresInSeconds },
    );
  }

  // Xoá mọi file có key bắt đầu bằng prefix (S3 không có thư mục thật)
  async deleteFolder(prefix: string) {
    let continuationToken: string | undefined;
    do {
      // Mỗi lần liệt kê tối đa 1000 file → lặp tới khi hết
      const list = await this.client.send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          Prefix: prefix,
          ContinuationToken: continuationToken,
        }),
      );
      const keys = (list.Contents ?? []).map((object) => ({ Key: object.Key }));
      if (keys.length > 0) {
        const result = await this.client.send(
          new DeleteObjectsCommand({
            Bucket: this.bucket,
            Delete: { Objects: keys },
          }),
        );
        // S3 không báo lỗi khi xoá hỏng 1 vài file, mà trả về trong Errors
        if (result.Errors?.length) {
          throw new Error(
            `Không xoá được ${result.Errors.length} file trên S3`,
          );
        }
      }
      continuationToken = list.NextContinuationToken;
    } while (continuationToken);
  }
}
