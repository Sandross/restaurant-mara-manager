import { Body, Controller, Delete, Get, HttpCode, Inject, Injectable, NotFoundException, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { PartialType } from '@nestjs/mapped-types';
import { asc, desc, eq } from 'drizzle-orm';
import { IsIn, IsNumber, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { AdminAuthGuard } from '../auth/admin-auth.guard';
import { Db, DB } from '../db/db';
import { stockItems, stockMovements } from '../db/schema';
import { applyMovement, isLow } from '../domain/stock';

export class CreateStockItemDto {
  @IsString() @MinLength(1) @MaxLength(120) name!: string;
  @IsString() @MinLength(1) @MaxLength(20) unit!: string;
  @IsNumber({ maxDecimalPlaces: 3 }) @Min(0) quantity!: number;
  @IsNumber({ maxDecimalPlaces: 3 }) @Min(0) minQuantity!: number;
}
export class UpdateStockItemDto extends PartialType(CreateStockItemDto) {}
export class MovementDto {
  @IsIn(['IN', 'OUT']) type!: 'IN' | 'OUT';
  @IsNumber({ maxDecimalPlaces: 3 }) @Min(0.001) quantity!: number;
  @IsOptional() @IsString() @MaxLength(200) note?: string;
}

const withLow = <T extends { quantity: number; minQuantity: number }>(i: T) => ({ ...i, low: isLow(i.quantity, i.minQuantity) });

@Injectable()
export class StockService {
  constructor(@Inject(DB) private readonly db: Db) {}
  async list() { return (await this.db.select().from(stockItems).orderBy(asc(stockItems.name))).map(withLow); }
  async create(dto: CreateStockItemDto) {
    const [r] = await this.db.insert(stockItems).values(dto).returning();
    return withLow(r);
  }
  async update(id: string, dto: UpdateStockItemDto) {
    const [r] = Object.keys(dto).length
      ? await this.db.update(stockItems).set(dto).where(eq(stockItems.id, id)).returning()
      : await this.db.select().from(stockItems).where(eq(stockItems.id, id));
    if (!r) throw new NotFoundException('stock item not found');
    return withLow(r);
  }
  async remove(id: string) {
    const r = await this.db.delete(stockItems).where(eq(stockItems.id, id)).returning({ id: stockItems.id });
    if (!r.length) throw new NotFoundException('stock item not found');
  }
  async movements(id: string) {
    return this.db.select().from(stockMovements).where(eq(stockMovements.stockItemId, id)).orderBy(desc(stockMovements.createdAt));
  }
  async move(id: string, dto: MovementDto) {
    return this.db.transaction(async (tx) => {
      const [item] = await tx.select().from(stockItems).where(eq(stockItems.id, id)).for('update');
      if (!item) throw new NotFoundException('stock item not found');
      const next = applyMovement(item.quantity, dto.type, dto.quantity);
      await tx.insert(stockMovements).values({ stockItemId: id, type: dto.type, quantity: dto.quantity, note: dto.note ?? null });
      const [u] = await tx.update(stockItems).set({ quantity: next }).where(eq(stockItems.id, id)).returning();
      return withLow(u);
    });
  }
}

@Controller('admin/stock/items')
@UseGuards(AdminAuthGuard)
export class StockController {
  constructor(private readonly svc: StockService) {}
  @Get() list() { return this.svc.list(); }
  @Post() create(@Body() dto: CreateStockItemDto) { return this.svc.create(dto); }
  @Patch(':id') update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateStockItemDto) { return this.svc.update(id, dto); }
  @Delete(':id') @HttpCode(204) remove(@Param('id', ParseUUIDPipe) id: string) { return this.svc.remove(id); }
  @Get(':id/movements') movements(@Param('id', ParseUUIDPipe) id: string) { return this.svc.movements(id); }
  @Post(':id/movements') move(@Param('id', ParseUUIDPipe) id: string, @Body() dto: MovementDto) { return this.svc.move(id, dto); }
}
