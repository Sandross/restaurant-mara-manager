import { BadRequestException, Body, Controller, Get, Inject, Injectable, Put, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsInt, IsOptional, IsString, Matches, Max, Min, ValidateNested } from 'class-validator';
import { asc } from 'drizzle-orm';
import { AdminAuthGuard } from '../auth/admin-auth.guard';
import { Db, DB } from '../db/db';
import { businessHours } from '../db/schema';
import { DayHours, HHMM, validateWeek } from '../domain/hours';

export class DayHoursDto {
  @IsInt() @Min(0) @Max(6) weekday!: number;
  @IsBoolean() open!: boolean;
  @IsOptional() @IsString() @Matches(HHMM, { message: 'opens deve estar no formato HH:MM' }) opens?: string | null;
  @IsOptional() @IsString() @Matches(HHMM, { message: 'closes deve estar no formato HH:MM' }) closes?: string | null;
}
export class SaveHoursDto {
  @IsArray() @ArrayMinSize(7) @ArrayMaxSize(7) @ValidateNested({ each: true }) @Type(() => DayHoursDto) days!: DayHoursDto[];
}

@Injectable()
export class BusinessHoursService {
  constructor(@Inject(DB) private readonly db: Db) {}

  list(): Promise<DayHours[]> {
    return this.db.select().from(businessHours).orderBy(asc(businessHours.weekday));
  }
  async get() {
    const days = await this.list();
    return { configured: days.length > 0, days };
  }
  async save(dto: SaveHoursDto) {
    const days: DayHours[] = dto.days.map((d) => ({
      weekday: d.weekday, open: d.open, opens: d.open ? d.opens ?? null : null, closes: d.open ? d.closes ?? null : null,
    }));
    const err = validateWeek(days);
    if (err) throw new BadRequestException(err);
    await this.db.transaction(async (tx) => {
      await tx.delete(businessHours);
      await tx.insert(businessHours).values(days);
    });
    return this.get();
  }
}

@Controller('admin/business-hours')
@UseGuards(AdminAuthGuard)
export class BusinessHoursController {
  constructor(private readonly svc: BusinessHoursService) {}
  @Get() get() { return this.svc.get(); }
  @Put() save(@Body() dto: SaveHoursDto) { return this.svc.save(dto); }
}
