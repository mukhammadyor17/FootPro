import { Module } from '@nestjs/common';
import { ApplicationsModule } from '../applications/applications.module';
import { BookingsModule } from '../bookings/bookings.module';
import { FieldsModule } from '../fields/fields.module';
import { StadiumsModule } from '../stadiums/stadiums.module';
import { UsersModule } from '../users/users.module';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [
    StadiumsModule,
    FieldsModule,
    UsersModule,
    BookingsModule,
    ApplicationsModule,
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
