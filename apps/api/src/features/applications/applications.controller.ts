import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { RateLimit } from '../../core/rate-limit/rate-limit.decorator';
import { ApplicationsService } from './applications.service';
import { CreateApplicationDto } from './dto/create-application.dto';

// Список и отклонение — в AdminController.
@ApiTags('applications')
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Post()
  @RateLimit('application')
  @HttpCode(HttpStatus.NO_CONTENT)
  async create(@Body() dto: CreateApplicationDto): Promise<void> {
    await this.applicationsService.create(dto);
  }
}
