import { ApiProperty } from '@nestjs/swagger';
import { IsDateString } from 'class-validator';

export class GetScheduleDto {
  @ApiProperty({
    example: '2026-08-10',
    description: 'Дата в формате YYYY-MM-DD',
  })
  @IsDateString()
  date: string;
}
