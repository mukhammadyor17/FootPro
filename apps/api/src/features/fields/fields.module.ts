import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StadiumsModule } from '../stadiums/stadiums.module';
import { Field } from './entities/field.entity';
import { FieldsService } from './fields.service';
import { FieldsController } from './fields.controller';
import { StadiumFieldsController } from './stadium-fields.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Field]), StadiumsModule],
  controllers: [FieldsController, StadiumFieldsController],
  providers: [FieldsService],
  exports: [FieldsService],
})
export class FieldsModule {}
