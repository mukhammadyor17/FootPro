import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import {
  CurrentUser,
  type CurrentUserPayload,
} from '../../shared/decorators/current-user.decorator';
import { UserRole } from '../../shared/enums/user-role.enum';
import { CreateBookingDto } from '../bookings/dto/create-booking.dto';
import { BookingsDayDto } from '../bookings/dto/list-bookings.dto';
import { CreateFieldDto } from '../fields/dto/create-field.dto';
import { UpdateFieldDto } from '../fields/dto/update-field.dto';
import { UpdateStadiumDto } from '../stadiums/dto/update-stadium.dto';
import { AdminService } from './admin.service';
import { AdminCreateStadiumDto } from './dto/admin-create-stadium.dto';
import { AdminUserDto, UpdateAdminUserDto } from './dto/admin-user.dto';
import { ListAdminBookingsDto } from './dto/list-admin-bookings.dto';
import { ListAdminStadiumsDto } from './dto/list-admin-stadiums.dto';

// Одобрение и отклонение — в StadiumsController: PATCH /stadiums/:id/approve|reject.
@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('summary')
  summary() {
    return this.adminService.getSummary();
  }

  // ── Заявки ──
  @Get('applications')
  applications() {
    return this.adminService.listApplications();
  }

  @Patch('applications/:id/reject')
  @HttpCode(HttpStatus.NO_CONTENT)
  rejectApplication(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.rejectApplication(id);
  }

  // ── Менеджеры ──
  @Get('users')
  users() {
    return this.adminService.listUsers();
  }

  @Post('users')
  createUser(@Body() dto: AdminUserDto) {
    return this.adminService.createUser(dto);
  }

  @Patch('users/:id')
  updateUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAdminUserDto,
  ) {
    return this.adminService.updateUser(id, dto);
  }

  /** Новый временный пароль; прежние сессии менеджера завершаются. */
  @Post('users/:id/password')
  resetPassword(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.resetPassword(id);
  }

  @Patch('users/:id/block')
  block(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.setBlocked(id, true);
  }

  @Patch('users/:id/unblock')
  unblock(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.setBlocked(id, false);
  }

  // ── Стадионы и поля ──
  @Get('stadiums')
  stadiums(@Query() query: ListAdminStadiumsDto) {
    return this.adminService.listStadiums(query.status);
  }

  @Post('stadiums')
  createStadium(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: AdminCreateStadiumDto,
  ) {
    return this.adminService.createStadium(user.id, dto);
  }

  @Get('stadiums/:id')
  stadium(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getStadium(id);
  }

  @Patch('stadiums/:id')
  updateStadium(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStadiumDto,
  ) {
    return this.adminService.updateStadium(id, dto);
  }

  @Get('stadiums/:id/availability')
  availability(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: BookingsDayDto,
  ) {
    return this.adminService.getAvailability(id, query.date);
  }

  @Get('stadiums/:id/fields')
  fields(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.listFields(id);
  }

  @Post('stadiums/:id/fields')
  createField(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateFieldDto,
  ) {
    return this.adminService.createField(id, dto);
  }

  @Patch('fields/:id')
  updateField(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFieldDto,
  ) {
    return this.adminService.updateField(id, dto);
  }

  @Delete('fields/:id')
  removeField(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.removeField(id);
  }

  // ── Брони ──
  @Get('bookings')
  bookings(@Query() query: ListAdminBookingsDto) {
    return this.adminService.listBookings(query);
  }

  @Post('bookings')
  createBooking(@Body() dto: CreateBookingDto) {
    return this.adminService.createBooking(dto);
  }

  @Patch('bookings/:id/confirm')
  confirmBooking(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.confirmBooking(id);
  }

  @Patch('bookings/:id/cancel')
  cancelBooking(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.cancelBooking(id);
  }
}
