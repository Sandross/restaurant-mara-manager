import { Body, Controller, Delete, Get, HttpCode, Inject, Injectable, NotFoundException, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { PartialType } from '@nestjs/mapped-types';
import { asc, desc, eq } from 'drizzle-orm';
import { IsBoolean, IsInt, IsISO8601, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { AdminAuthGuard } from '../auth/admin-auth.guard';
import { Db, DB } from '../db/db';
import { employeePayments, employees } from '../db/schema';

export class CreateEmployeeDto {
  @IsString() @MinLength(1) @MaxLength(120) name!: string;
  @IsString() @MinLength(1) @MaxLength(80) role!: string;
  @IsInt() @Min(0) monthlySalaryCents!: number;
  @IsOptional() @IsBoolean() active?: boolean;
}
export class UpdateEmployeeDto extends PartialType(CreateEmployeeDto) {}
export class CreatePaymentDto {
  @IsInt() @Min(1) amountCents!: number;
  @IsISO8601() paidAt!: string;
  @IsOptional() @IsString() @MaxLength(60) reference?: string;
  @IsOptional() @IsString() @MaxLength(200) note?: string;
}

@Injectable()
export class EmployeesService {
  constructor(@Inject(DB) private readonly db: Db) {}
  list() { return this.db.select().from(employees).orderBy(asc(employees.name)); }
  async create(dto: CreateEmployeeDto) { return (await this.db.insert(employees).values(dto).returning())[0]; }
  async update(id: string, dto: UpdateEmployeeDto) {
    const [r] = Object.keys(dto).length
      ? await this.db.update(employees).set(dto).where(eq(employees.id, id)).returning()
      : await this.db.select().from(employees).where(eq(employees.id, id));
    if (!r) throw new NotFoundException('employee not found');
    return r;
  }
  async remove(id: string) {
    const r = await this.db.delete(employees).where(eq(employees.id, id)).returning({ id: employees.id });
    if (!r.length) throw new NotFoundException('employee not found');
  }
  private async ensure(id: string) {
    const [e] = await this.db.select({ id: employees.id }).from(employees).where(eq(employees.id, id));
    if (!e) throw new NotFoundException('employee not found');
  }
  async payments(id: string) {
    await this.ensure(id);
    return this.db.select().from(employeePayments).where(eq(employeePayments.employeeId, id)).orderBy(desc(employeePayments.paidAt));
  }
  async addPayment(id: string, dto: CreatePaymentDto) {
    await this.ensure(id);
    const [r] = await this.db.insert(employeePayments).values({
      employeeId: id, amountCents: dto.amountCents, paidAt: dto.paidAt.slice(0, 10), reference: dto.reference ?? null, note: dto.note ?? null,
    }).returning();
    return r;
  }
}

@Controller('admin/employees')
@UseGuards(AdminAuthGuard)
export class EmployeesController {
  constructor(private readonly svc: EmployeesService) {}
  @Get() list() { return this.svc.list(); }
  @Post() create(@Body() dto: CreateEmployeeDto) { return this.svc.create(dto); }
  @Patch(':id') update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateEmployeeDto) { return this.svc.update(id, dto); }
  @Delete(':id') @HttpCode(204) remove(@Param('id', ParseUUIDPipe) id: string) { return this.svc.remove(id); }
  @Get(':id/payments') payments(@Param('id', ParseUUIDPipe) id: string) { return this.svc.payments(id); }
  @Post(':id/payments') pay(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreatePaymentDto) { return this.svc.addPayment(id, dto); }
}
