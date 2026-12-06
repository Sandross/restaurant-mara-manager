import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../config/env';
import { newPhotoKey, StorageProvider } from './storage';

export class S3Storage implements StorageProvider {
  private readonly client = new S3Client({ region: env().s3.region });

  async createPhotoUpload(contentType: string) {
    const { bucket, region, publicBaseUrl } = env().s3;
    const key = `menu/${newPhotoKey(contentType)}`;
    const uploadUrl = await getSignedUrl(
      this.client,
      new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType }),
      { expiresIn: 300 },
    );
    const base = (publicBaseUrl ?? `https://${bucket}.s3.${region}.amazonaws.com`).replace(/\/$/, '');
    return { uploadUrl, photoUrl: `${base}/${key}` };
  }
}
