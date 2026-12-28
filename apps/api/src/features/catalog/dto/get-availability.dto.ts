import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, Matches } from 'class-validator';

export class GetAvailabilityDto {
  @ApiProperty({
    example: '2026-09-26',
    description: 'Дата по времени стадиона, YYYY-MM-DD',
  })
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date: string;
}
