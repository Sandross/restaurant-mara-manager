import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { CreateOrderDto } from './public.dto';
import { PublicService } from './public.service';

@Controller('public')
@UseGuards(ThrottlerGuard)
export class PublicController {
  constructor(private readonly svc: PublicService) {}

  @Get('menu')
  menu() { return this.svc.menu(); }

  @Post('orders')
  @HttpCode(201)
  @Throttle({ default: { limit: Number(process.env.RATE_LIMIT_ORDERS ?? 10), ttl: 60_000 } })
  create(@Body() dto: CreateOrderDto) { return this.svc.createOrder(dto); }
}
