import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FieldsService } from './fields.service';

@ApiTags('fields')
@Controller('stadiums')
export class StadiumFieldsController {
  constructor(private readonly fieldsService: FieldsService) {}

  @Get(':stadiumId/fields')
  findActiveFields(@Param('stadiumId') stadiumId: string) {
    return this.fieldsService.findActiveByStadiumId(stadiumId);
  }
}
