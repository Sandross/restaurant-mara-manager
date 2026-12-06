import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { DbModule } from './db/db.module';
import { StorageModule } from './storage/storage.module';
import { AdminAuthGuard } from './auth/admin-auth.guard';
import { HealthController } from './health.controller';
import { PublicController } from './public/public.controller';
import { PublicService } from './public/public.service';
import { MenuItemsController, MenuItemsService } from './admin/menu-items';
import { UploadsController } from './admin/uploads.controller';
import { AdminOrdersController, AdminOrdersService } from './admin/orders';
import { FinanceController, FinanceService } from './admin/finance';
import { StockController, StockService } from './admin/stock';
import { BusinessHoursController, BusinessHoursService } from './admin/business-hours';
import { EmployeesController, EmployeesService } from './admin/employees';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: Number(process.env.RATE_LIMIT_PUBLIC ?? 60) }]),
    DbModule,
    StorageModule,
  ],
  controllers: [
    HealthController, PublicController, MenuItemsController, UploadsController, AdminOrdersController,
    FinanceController, StockController, EmployeesController, BusinessHoursController,
  ],
  providers: [
    AdminAuthGuard, PublicService, MenuItemsService, AdminOrdersService, FinanceService, StockService, EmployeesService, BusinessHoursService,
  ],
})
export class AppModule {}
