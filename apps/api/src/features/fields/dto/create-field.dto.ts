import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import { FieldSurface } from '../entities/field-surface.enum';

export class CreateFieldDto {
  @ApiProperty({ example: 'Field A' })
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty({ enum: FieldSurface, example: FieldSurface.GRASS })
  @IsEnum(FieldSurface)
  surface: FieldSurface;

  @ApiProperty({ example: 10 })
  @IsInt()
  @Min(1)
  capacity: number;

  @ApiProperty({ example: 150.5 })
  @IsNumber()
  @Min(0)
  pricePerHour: number;

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
