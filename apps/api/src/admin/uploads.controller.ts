import {
  BadRequestException, Body, Controller, HttpCode, Inject, Param, Post, Put, Req, UseGuards,
} from '@nestjs/common';
import { IsString } from 'class-validator';
import { AdminAuthGuard } from '../auth/admin-auth.guard';
import { LocalStorage, LOCAL_KEY_RE } from '../storage/local.storage';
import { STORAGE, StorageProvider } from '../storage/storage';

class PhotoUploadDto { @IsString() contentType!: string; }

@Controller('admin/uploads')
@UseGuards(AdminAuthGuard)
export class UploadsController {
  constructor(@Inject(STORAGE) private readonly storage: StorageProvider, private readonly local: LocalStorage) {}

  @Post('photo') @HttpCode(200)
  photo(@Body() dto: PhotoUploadDto) { return this.storage.createPhotoUpload(dto.contentType); }

  /** Destino do uploadUrl em dev (sem S3): PUT com o binario da imagem. */
  @Put('local/:key') @HttpCode(204)
  async putLocal(@Param('key') key: string, @Req() req: { body: unknown }) {
    if (!LOCAL_KEY_RE.test(key)) throw new BadRequestException('invalid key');
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) throw new BadRequestException('send the image bytes with its Content-Type');
    await this.local.save(key, req.body);
  }
}
