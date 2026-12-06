import {
  Body, Controller, Delete, Get, HttpCode, Inject, Injectable, NotFoundException, Param, ParseUUIDPipe, Patch, Post, UseGuards,
} from '@nestjs/common';
import { PartialType } from '@nestjs/mapped-types';
import { asc, eq } from 'drizzle-orm';
import { IsBoolean, IsInt, IsOptional, IsString, IsUrl, MaxLength, Min, MinLength } from 'class-validator';
import { AdminAuthGuard } from '../auth/admin-auth.guard';
import { Db, DB } from '../db/db';
import { menuItems } from '../db/schema';

export class CreateMenuItemDto {
  @IsString() @MinLength(1) @MaxLength(120) name!: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsInt() @Min(0) priceCents!: number;
  @IsOptional() @IsUrl({ require_tld: false, require_protocol: true }) photoUrl?: string | null;
  @IsOptional() @IsBoolean() availableToday?: boolean;
  @IsOptional() @IsInt() sortOrder?: number;
}
export class UpdateMenuItemDto extends PartialType(CreateMenuItemDto) {}
export class AvailabilityDto { @IsBoolean() availableToday!: boolean; }

@Injectable()
export class MenuItemsService {
  constructor(@Inject(DB) private readonly db: Db) {}
  list() { return this.db.select().from(menuItems).orderBy(asc(menuItems.sortOrder), asc(menuItems.name)); }
  async create(dto: CreateMenuItemDto) {
    const [r] = await this.db.insert(menuItems).values(dto).returning();
    return r;
  }
  async update(id: string, dto: UpdateMenuItemDto) {
    if (Object.keys(dto).length === 0) return this.get(id);
    const [r] = await this.db.update(menuItems).set(dto).where(eq(menuItems.id, id)).returning();
    if (!r) throw new NotFoundException('menu item not found');
    return r;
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
  @Post(':id/availability') @HttpCode(200)
  availability(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AvailabilityDto) { return this.svc.update(id, dto); }
}
