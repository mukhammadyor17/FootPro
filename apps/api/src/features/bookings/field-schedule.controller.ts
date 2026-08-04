import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BookingsService } from './bookings.service';
import { GetScheduleDto } from './dto/get-schedule.dto';

@ApiTags('bookings')
@Controller('fields')
export class FieldScheduleController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get(':fieldId/schedule')
  getSchedule(
    @Param('fieldId') fieldId: string,
    @Query() query: GetScheduleDto,
  ) {
    return this.bookingsService.getSchedule(fieldId, query.date);
  }
}
