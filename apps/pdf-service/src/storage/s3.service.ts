import { Injectable } from '@nestjs/common';
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const DEFAULT_PRESIGN_EXPIRES_SECONDS = 15 * 60;

const BUCKET = process.env.AWS_S3_DEFAULT_BUCKET;
const BASE_PATH = process.env.AWS_S3_BASE_PATH;

//  "<base>/pdf/<id>/" || "pdf/<id>/"
export function pdfFolder(conversionId: string): string {
  if (BASE_PATH) return `${BASE_PATH}/pdf/${conversionId}/`;
  return `pdf/${conversionId}/`;
}

// key thumbnail: page-1.webp -> page-1-thumb.webp
export function thumbKey(pageKey: string): string {
  return pageKey.replace('.webp', '-thumb.webp');
}

// remove base path
export function removeBasePath(key: string): string {
  if (!BASE_PATH) return key;
  return key.replace(`${BASE_PATH}/`, '');
}

export interface PresignOptions {
  downloadName?: string;
  expiresIn?: number;
}

@Injectable()
export class S3Service {
  private readonly client: S3Client;

  constructor() {
    const endpoint = process.env.S3_ENDPOINT;
    const usePathStyle = Boolean(endpoint);

    this.client = new S3Client({
      endpoint,
      forcePathStyle: usePathStyle,
      region: process.env.AWS_DEFAULT_REGION,
    });
  }

  // upload file
  async putObject(
    key: string,
    body: Uint8Array,
    contentType: string,
  ): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }

  // download file
  async getObject(key: string): Promise<Buffer> {
    const response = await this.client.send(
      new GetObjectCommand({
        Bucket: BUCKET,
        Key: key,
      }),
    );

    const bytes = await response.Body!.transformToByteArray();
    return Buffer.from(bytes);
  }

  // get url img
  getPresignedUrl(key: string, options?: PresignOptions): Promise<string> {
    let expiresIn = DEFAULT_PRESIGN_EXPIRES_SECONDS;
    if (options && options.expiresIn !== undefined) {
      expiresIn = options.expiresIn;
    }

    let contentDisposition: string | undefined;
    if (options && options.downloadName) {
      contentDisposition = `attachment; filename*=UTF-8''${encodeURIComponent(options.downloadName)}`;
    }

    const command = new GetObjectCommand({
      Bucket: BUCKET,
      Key: key,
      ResponseContentDisposition: contentDisposition,
    });

    return getSignedUrl(this.client, command, { expiresIn });
  }

  // delete folder
  async deleteFolder(prefix: string): Promise<void> {
    const listResult = await this.client.send(
      new ListObjectsV2Command({ Bucket: BUCKET, Prefix: prefix }),
    );

    const objects = listResult.Contents || [];
    if (objects.length === 0) return;

    await this.client.send(
      new DeleteObjectsCommand({
        Bucket: BUCKET,
        Delete: { Objects: objects.map((object) => ({ Key: object.Key })) },
      }),
    );

    if (listResult.IsTruncated) await this.deleteFolder(prefix);
  }
}
