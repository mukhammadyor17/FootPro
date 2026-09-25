import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CatalogService } from './catalog.service';
import { ListStadiumsDto } from './dto/list-stadiums.dto';
import { GetAvailabilityDto } from './dto/get-availability.dto';

/**
 * Публичные эндпоинты маркетплейса, без авторизации.
 * ⚠️ Делит префикс /stadiums со StadiumsController: его маршруты (`me`, `:id/review`)
 * регистрируются раньше, потому что CatalogModule импортирует StadiumsModule.
 */
@ApiTags('catalog')
@Controller('stadiums')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  list(@Query() query: ListStadiumsDto) {
    return this.catalogService.list(query.district);
  }

  @Get(':id')
  details(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalogService.details(id);
  }

  @Get(':id/availability')
  availability(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: GetAvailabilityDto,
  ) {
    return this.catalogService.availability(id, query.date);
  }
}
