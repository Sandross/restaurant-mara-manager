import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';

export const STORAGE = Symbol('STORAGE');

export interface StorageProvider {
  /** Prepara um upload de foto. O cliente faz PUT do binario em uploadUrl. */
  createPhotoUpload(contentType: string): Promise<{ uploadUrl: string; photoUrl: string }>;
}

export const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export function newPhotoKey(contentType: string): string {
  const ext = EXT[contentType];
  if (!ext) throw new BadRequestException('contentType must be image/jpeg, image/png or image/webp');
  return `${randomUUID()}.${ext}`;
}
