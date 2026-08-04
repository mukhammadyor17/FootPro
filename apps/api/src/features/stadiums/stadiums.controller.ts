import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { Public } from '../../shared/decorators/public.decorator';
import {
  CurrentUser,
  type CurrentUserPayload,
} from '../../shared/decorators/current-user.decorator';
import { StadiumsService } from './stadiums.service';
import { CreateStadiumDto } from './dto/create-stadium.dto';
import { UpdateStadiumDto } from './dto/update-stadium.dto';

@ApiTags('stadiums')
@ApiBearerAuth()
@Controller('stadiums')
@UseGuards(JwtAuthGuard)
export class StadiumsController {
  constructor(private readonly stadiumsService: StadiumsService) {}

  @Post()
  create(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CreateStadiumDto,
  ) {
    return this.stadiumsService.createForAccount(user.id, dto);
  }

  @Get('me')
  async findMine(@CurrentUser() user: CurrentUserPayload) {
    const stadium = await this.stadiumsService.findByAccountId(user.id);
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
    return this.stadiumsService.updateForAccount(user.id, dto);
  }

  @Get(':id')
  @Public()
  async findOne(@Param('id') id: string) {
    const stadium = await this.stadiumsService.findById(id);
    if (!stadium) {
      throw new NotFoundException('Stadium not found');
    }
    return {
      id: stadium.id,
      name: stadium.name,
      address: stadium.address,
      createdAt: stadium.createdAt,
    };
  }
}
