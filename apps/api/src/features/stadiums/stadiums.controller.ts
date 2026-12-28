import {
  Body,
  Get,
  Post,
  Param,
  ParseUUIDPipe,
  Patch,
  Controller,
  HttpCode,
  HttpStatus,
  UseGuards,
  NotFoundException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import {
  CurrentUser,
  type CurrentUserPayload,
} from '../../shared/decorators/current-user.decorator';
import { UserRole } from '../../shared/enums/user-role.enum';
import { StadiumsService } from './stadiums.service';
import { CreateStadiumDto } from './dto/create-stadium.dto';
import { RejectStadiumDto } from './dto/reject-stadium.dto';
import { UpdateStadiumDto } from './dto/update-stadium.dto';

// Публичные GET /stadiums и GET /stadiums/:id — в CatalogController.
@ApiTags('stadiums')
@ApiBearerAuth()
@Controller('stadiums')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StadiumsController {
  constructor(private readonly stadiumsService: StadiumsService) {}

  @Post()
  @Roles(UserRole.STADIUM_MANAGER)
  create(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CreateStadiumDto,
  ) {
    return this.stadiumsService.createForManager(user.id, dto);
  }

  @Get('me')
  async findMine(@CurrentUser() user: CurrentUserPayload) {
    const stadium = await this.stadiumsService.findByManagerId(user.id);
    if (!stadium) {
      throw new NotFoundException('Stadium not found');
    }
    return stadium;
  }

  @Patch('me')
  updateMine(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: UpdateStadiumDto,
  ) {
    return this.stadiumsService.updateForManager(user.id, dto);
  }

  /** Отклонённый стадион — снова на модерацию. */
  @Post('me/resubmit')
  @HttpCode(HttpStatus.OK)
  resubmit(@CurrentUser() user: CurrentUserPayload) {
    return this.stadiumsService.resubmitForManager(user.id);
  }

  @Patch(':id/approve')
  @Roles(UserRole.SUPER_ADMIN)
  approve(
    @CurrentUser() user: CurrentUserPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.stadiumsService.approve(id, user.id);
  }

  @Patch(':id/reject')
  @Roles(UserRole.SUPER_ADMIN)
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectStadiumDto,
  ) {
    return this.stadiumsService.reject(id, dto.reason);
  }

  @Get(':id/review')
  findForReview(
    @CurrentUser() user: CurrentUserPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.stadiumsService.findByIdForReview(id, user);
  }
}
