import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, Matches } from 'class-validator';
import { BookingStatus } from '../entities/booking-status.enum';

export class BookingsDayDto {
  @ApiProperty({
    example: '2026-09-26',
    description: 'Дата по времени стадиона, YYYY-MM-DD',
  })
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date: string;
}

export class ListBookingsDto {
  @ApiProperty({
    required: false,
    example: '2026-09-26',
    description: 'Без даты — все брони, которые ещё не закончились',
  })
  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date?: string;

  @ApiProperty({ required: false, enum: BookingStatus })
  @IsOptional()
  @IsEnum(BookingStatus)
  status?: BookingStatus;
}
