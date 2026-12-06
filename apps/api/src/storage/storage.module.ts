import { Global, Module } from '@nestjs/common';
import { env } from '../config/env';
import { LocalStorage } from './local.storage';
import { S3Storage } from './s3.storage';
import { STORAGE } from './storage';

@Global()
@Module({
  providers: [
    LocalStorage,
    { provide: STORAGE, useFactory: (local: LocalStorage) => (env().s3.bucket ? new S3Storage() : local), inject: [LocalStorage] },
  ],
  exports: [STORAGE, LocalStorage],
})
export class StorageModule {}
