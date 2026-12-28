import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RateLimit } from '../../core/rate-limit/rate-limit.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import {
  CurrentUser,
  type CurrentUserPayload,
} from '../../shared/decorators/current-user.decorator';
import { BookingsService } from './bookings.service';
import { BookingsDayDto, ListBookingsDto } from './dto/list-bookings.dto';
import { CreateBookingDto } from './dto/create-booking.dto';

@ApiTags('bookings')
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @RateLimit('booking')
  create(@Body() dto: CreateBookingDto) {
    return this.bookingsService.create(dto);
  }

  /** Брони своего стадиона. */
  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  list(
    @CurrentUser() user: CurrentUserPayload,
    @Query() query: ListBookingsDto,
  ) {
    return this.bookingsService.listForManager(user.id, query);
  }

  /** Сетка своих активных полей — в том числе пока стадион на модерации. */
  @Get('availability')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  availability(
    @CurrentUser() user: CurrentUserPayload,
    @Query() query: BookingsDayDto,
  ) {
    return this.bookingsService.getManagerAvailability(user.id, query.date);
  }

  /** Менеджер сам занимает слот, например по звонку: бронь сразу подтверждена. */
  @Post('manual')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  createManual(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CreateBookingDto,
  ) {
    return this.bookingsService.createManual(user.id, dto);
  }

  /** Публичный статус брони для игрока (ссылка после бронирования). */
  @Get(':id')
  findPublic(@Param('id', ParseUUIDPipe) id: string) {
    return this.bookingsService.getPublicById(id);
  }

  @Patch(':id/confirm')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  confirm(
    @CurrentUser() user: CurrentUserPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.bookingsService.confirm(user.id, id);
  }

  @Patch(':id/cancel')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  cancel(
    @CurrentUser() user: CurrentUserPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.bookingsService.cancel(user.id, id);
  }
}
