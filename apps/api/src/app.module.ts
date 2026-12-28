import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './features/users/users.module';
import { AdminModule } from './features/admin/admin.module';
import { ApplicationsModule } from './features/applications/applications.module';
import { AuthModule } from './features/auth/auth.module';
import { StadiumsModule } from './features/stadiums/stadiums.module';
import { FieldsModule } from './features/fields/fields.module';
import { BookingsModule } from './features/bookings/bookings.module';
import { HealthModule } from './core/health/health.module';
import { CatalogModule } from './features/catalog/catalog.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { config } from '@/core/database/orm.config';

@Module({
  imports: [
    TypeOrmModule.forRoot(config),
    ScheduleModule.forRoot(),
    // Действует только там, где стоит @RateLimit(). Счётчики — в памяти процесса.
    ThrottlerModule.forRoot({
      throttlers: [{ limit: 100, ttl: 60_000 }],
      skipIf: () => process.env.RATE_LIMIT_ENABLED === 'false',
    }),
    HealthModule,
    UsersModule,
    AuthModule,
    StadiumsModule,
    FieldsModule,
    BookingsModule,
    ApplicationsModule,
    AdminModule,
    // Последним: его GET /stadiums/:id не должен перехватывать /stadiums/me
    CatalogModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
