import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength, ValidateNested,
} from 'class-validator';

export class OrderItemDto {
  @IsUUID() menuItemId!: string;
  @IsInt() @Min(1) @Max(100) qty!: number;
  @IsOptional() @IsString() @MaxLength(200) notes?: string | null;
}

export class CreateOrderDto {
  @IsString() @MinLength(1) @MaxLength(100) customerName!: string;
  @Matches(/^\+?[\d\s()-]{8,20}$/, { message: 'customerPhone is invalid' }) customerPhone!: string;
  @IsIn(['DELIVERY', 'PICKUP']) type!: 'DELIVERY' | 'PICKUP';
  @IsOptional() @IsString() @MaxLength(300) address?: string | null;
  @IsOptional() @IsString() @MaxLength(500) notes?: string | null;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => OrderItemDto)
  items!: OrderItemDto[];
}
