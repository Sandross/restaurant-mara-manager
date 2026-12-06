import { mkdir, writeFile } from 'fs/promises';
import { resolve } from 'path';
import { env } from '../config/env';
import { newPhotoKey, StorageProvider } from './storage';

export const LOCAL_KEY_RE = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export class LocalStorage implements StorageProvider {
  async createPhotoUpload(contentType: string) {
    const key = newPhotoKey(contentType);
    const base = env().publicBaseUrl;
    return { uploadUrl: `${base}/api/admin/uploads/local/${key}`, photoUrl: `${base}/uploads/${key}` };
  }

  async save(key: string, data: Buffer) {
    const dir = resolve(process.cwd(), env().uploadDir);
    await mkdir(dir, { recursive: true });
    await writeFile(resolve(dir, key), data);
  }
}
