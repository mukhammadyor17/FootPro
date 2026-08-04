import { ApiProperty } from '@nestjs/swagger';
import {
  IsISO8601,
  IsString,
  IsUUID,
  Matches,
  MinLength,
} from 'class-validator';

export class CreateBookingDto {
  @ApiProperty({ description: 'ID поля, которое бронируют' })
  @IsUUID()
  fieldId: string;

  @ApiProperty({ example: 'Alisher' })
  @IsString()
  @MinLength(2)
  customerName: string;

  @ApiProperty({ example: '+998901234567' })
  @IsString()
  @Matches(/^\+?\d{7,15}$/, {
    message: 'customerPhone must be a valid phone number',
  })
  customerPhone: string;

  @ApiProperty({
    description: 'Начало часового слота (ISO 8601)',
    example: '2026-08-10T18:00:00.000Z',
  })
  @IsISO8601()
  startTime: string;
}
