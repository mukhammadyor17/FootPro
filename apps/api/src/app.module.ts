import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AccountsModule } from './features/accounts/accounts.module';
import { AuthModule } from './features/auth/auth.module';
import { StadiumsModule } from './features/stadiums/stadiums.module';
import { FieldsModule } from './features/fields/fields.module';
import { BookingsModule } from './features/bookings/bookings.module';
import { HealthModule } from './core/health/health.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { config } from '@/core/database/orm.config';

@Module({
  imports: [
    TypeOrmModule.forRoot(config),
    ScheduleModule.forRoot(),
    HealthModule,
    AccountsModule,
    AuthModule,
    StadiumsModule,
    FieldsModule,
    BookingsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
