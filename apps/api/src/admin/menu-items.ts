import {
  BadRequestException, Body, ConflictException, Controller, Delete, Get, HttpCode, Inject, Injectable, NotFoundException, Param, ParseUUIDPipe, Patch, Post, UseGuards,
} from '@nestjs/common';
import { PartialType } from '@nestjs/mapped-types';
import { asc, eq, sql } from 'drizzle-orm';
import { ArrayUnique, IsArray, IsBoolean, IsInt, IsOptional, IsString, IsUrl, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';
import { AdminAuthGuard } from '../auth/admin-auth.guard';
import { Db, DB } from '../db/db';
import { menuItems } from '../db/schema';
import { WEEKDAY_PT, weekdayBR } from '../domain/time';

export class CreateMenuItemDto {
  @IsString() @MinLength(1) @MaxLength(120) name!: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsInt() @Min(0) priceCents!: number;
  @IsOptional() @IsUrl({ require_tld: false, require_protocol: true }) photoUrl?: string | null;
  @IsOptional() @IsBoolean() availableToday?: boolean;
  @IsOptional() @IsInt() sortOrder?: number;
  // null NÃO é aceito (coluna NOT NULL): só ausente (undefined) ou lista válida.
  @ValidateIf((_, v) => v !== undefined) @IsArray() @ArrayUnique() @IsInt({ each: true }) @Min(0, { each: true }) @Max(6, { each: true }) weekdays?: number[];
}
export class UpdateMenuItemDto extends PartialType(CreateMenuItemDto) {}
export class AvailabilityDto { @IsBoolean() availableToday!: boolean; }
export class ApplyWeekdayDto {
  @IsOptional() @IsInt() @Min(0) @Max(6) weekday?: number;
  /** Confirma desligar todos os pratos quando nenhum está programado para o dia. */
  @IsOptional() @IsBoolean() force?: boolean;
}

@Injectable()
export class MenuItemsService {
  constructor(@Inject(DB) private readonly db: Db) {}
  list() { return this.db.select().from(menuItems).orderBy(asc(menuItems.sortOrder), asc(menuItems.name)); }
  async create(dto: CreateMenuItemDto) {
    const [r] = await this.db.insert(menuItems).values(dto).returning();
    return r;
  }
  async update(id: string, dto: UpdateMenuItemDto) {
    // PartialType torna tudo @IsOptional (aceita null); weekdays é NOT NULL, então recusamos aqui.
    if ((dto as { weekdays?: unknown }).weekdays === null) throw new BadRequestException('weekdays não pode ser nulo.');
    if (Object.keys(dto).length === 0) return this.get(id);
    const [r] = await this.db.update(menuItems).set(dto).where(eq(menuItems.id, id)).returning();
    if (!r) throw new NotFoundException('menu item not found');
    return r;
  }
  /**
   * Monta o cardápio do dia: liga os pratos programados para o dia da semana e desliga os demais.
   * Se nenhum prato estiver programado, recusa (409) para não fechar a loja sem querer, a menos que `force`.
   */
  async applyWeekday(weekday = weekdayBR(), force = false) {
    const scheduled = await this.db.select({ id: menuItems.id }).from(menuItems).where(sql`${weekday} = any(${menuItems.weekdays})`);
    if (scheduled.length === 0 && !force) {
      throw new ConflictException(`Nenhum prato está programado para ${WEEKDAY_PT[weekday]}.`);
    }
    await this.db.update(menuItems).set({ availableToday: sql`${weekday} = any(${menuItems.weekdays})` });
    return { weekday, weekdayName: WEEKDAY_PT[weekday], scheduled: scheduled.length, items: await this.list() };
  }
  async get(id: string) {
    const [r] = await this.db.select().from(menuItems).where(eq(menuItems.id, id));
    if (!r) throw new NotFoundException('menu item not found');
    return r;
  }
  async remove(id: string) {
    const r = await this.db.delete(menuItems).where(eq(menuItems.id, id)).returning({ id: menuItems.id });
    if (!r.length) throw new NotFoundException('menu item not found');
  }
}

@Controller('admin/menu-items')
@UseGuards(AdminAuthGuard)
export class MenuItemsController {
  constructor(private readonly svc: MenuItemsService) {}
  @Get() list() { return this.svc.list(); }
  @Post() create(@Body() dto: CreateMenuItemDto) { return this.svc.create(dto); }
  @Patch(':id') update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMenuItemDto) { return this.svc.update(id, dto); }
  @Delete(':id') @HttpCode(204) remove(@Param('id', ParseUUIDPipe) id: string) { return this.svc.remove(id); }
  @Post('apply-weekday') @HttpCode(200) applyWeekday(@Body() dto: ApplyWeekdayDto) { return this.svc.applyWeekday(dto.weekday, dto.force); }
  @Post(':id/availability') @HttpCode(200)
  availability(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AvailabilityDto) { return this.svc.update(id, dto); }
}
