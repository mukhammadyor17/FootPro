import { Module } from '@nestjs/common';
import { StadiumsModule } from '../stadiums/stadiums.module';
import { FieldsModule } from '../fields/fields.module';
import { BookingsModule } from '../bookings/bookings.module';
import { CatalogService } from './catalog.service';
import { CatalogController } from './catalog.controller';

@Module({
  imports: [StadiumsModule, FieldsModule, BookingsModule],
  controllers: [CatalogController],
  providers: [CatalogService],
})
export class CatalogModule {}
