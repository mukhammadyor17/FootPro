import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FieldsModule } from '../fields/fields.module';
import { StadiumsModule } from '../stadiums/stadiums.module';
import { Booking } from './entities/booking.entity';
import { BookingsService } from './bookings.service';
import { BookingsController } from './bookings.controller';
import { FieldScheduleController } from './field-schedule.controller';
import { BookingsCron } from './bookings.cron';

@Module({
  imports: [TypeOrmModule.forFeature([Booking]), FieldsModule, StadiumsModule],
  controllers: [BookingsController, FieldScheduleController],
  providers: [BookingsService, BookingsCron],
  exports: [BookingsService],
})
export class BookingsModule {}
