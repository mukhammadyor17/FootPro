import {
  Body,
  Get,
  Post,
  Param,
  Patch,
  Controller,
  UseGuards,
  NotFoundException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { Public } from '../../shared/decorators/public.decorator';
import {
  CurrentUser,
  type CurrentUserPayload,
} from '../../shared/decorators/current-user.decorator';
import { UserRole } from '../../shared/enums/user-role.enum';
import { StadiumsService } from './stadiums.service';
import { CreateStadiumDto } from './dto/create-stadium.dto';
import { UpdateStadiumDto } from './dto/update-stadium.dto';
import { toPublicStadium } from './types/public-stadium.type';

@ApiTags('stadiums')
@ApiBearerAuth()
@Controller('stadiums')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StadiumsController {
  constructor(private readonly stadiumsService: StadiumsService) {}

  @Get()
  @Public()
  async findAllApproved() {
    const stadiums = await this.stadiumsService.findApproved();
    return stadiums.map(toPublicStadium);
  }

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

  @Patch(':id/approve')
  @Roles(UserRole.SUPER_ADMIN)
  approve(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.stadiumsService.approve(id, user.id);
  }

  @Patch(':id/reject')
  @Roles(UserRole.SUPER_ADMIN)
  reject(@Param('id') id: string) {
    return this.stadiumsService.reject(id);
  }

  @Get(':id/review')
  findForReview(
    @CurrentUser() user: CurrentUserPayload,
    @Param('id') id: string,
  ) {
    return this.stadiumsService.findByIdForReview(id, user);
  }

  @Get(':id')
  @Public()
  async findOne(@Param('id') id: string) {
    const stadium = await this.stadiumsService.findApprovedById(id);
    if (!stadium) {
      throw new NotFoundException('Stadium not found');
    }
    return toPublicStadium(stadium);
  }
}
