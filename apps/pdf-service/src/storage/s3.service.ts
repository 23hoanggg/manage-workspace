import { Injectable } from '@nestjs/common';
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  ListObjectsV2Command,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const BUCKET = process.env.AWS_S3_DEFAULT_BUCKET;
const BASE_PATH = process.env.AWS_S3_BASE_PATH;

// folder path
export function pdfFolder(conversionId: string) {
  return [BASE_PATH, 'pdf', conversionId].filter(Boolean).join('/') + '/';
}

// input path
export function removeBasePath(key: string) {
  return BASE_PATH ? key.replace(`${BASE_PATH}/`, '') : key;
}

type PresignOptions = {
  downloadName?: string;
  expiresIn?: number;
};

@Injectable()
export class S3Service {
  private readonly client = new S3Client({
    endpoint: process.env.S3_ENDPOINT,
    forcePathStyle: !!process.env.S3_ENDPOINT,
    region: process.env.AWS_DEFAULT_REGION,
  });

  // upload file
  async putObject(key: string, body: Uint8Array, contentType: string) {
    await this.client.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }

  // buffer -> convert img
  async getObject(key: string): Promise<Buffer> {
    const response = await this.client.send(
      new GetObjectCommand({ Bucket: BUCKET, Key: key }),
    );
    return Buffer.from(await response.Body!.transformToByteArray());
  }

  // get presign link img
  getPresignedUrl(
    key: string,
    { downloadName, expiresIn = 15 * 60 }: PresignOptions = {},
  ) {
    const command = new GetObjectCommand({
      Bucket: BUCKET,
      Key: key,
      ResponseContentDisposition: downloadName
        ? `attachment; filename="${downloadName}"`
        : undefined,
    });
    return getSignedUrl(this.client, command, { expiresIn });
  }

  // delete folder
  async deleteFolder(prefix: string) {
    const listObjectsResult = await this.client.send(
      new ListObjectsV2Command({
        Bucket: BUCKET,
        Prefix: prefix,
      }),
    );
    const objects = listObjectsResult.Contents ?? [];
    if (objects.length === 0) return;

    const objectIdentifiers = objects.map((o) => ({ Key: o.Key }));
    await this.client.send(
      new DeleteObjectsCommand({
        Bucket: BUCKET,
        Delete: { Objects: objectIdentifiers },
      }),
    );

    if (listObjectsResult.IsTruncated) await this.deleteFolder(prefix);
  }
}
