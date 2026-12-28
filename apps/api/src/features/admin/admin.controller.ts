import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { UserRole } from '../../shared/enums/user-role.enum';
import { AdminService } from './admin.service';
import { ListAdminStadiumsDto } from './dto/list-admin-stadiums.dto';

// Одобрение и отклонение — в StadiumsController: PATCH /stadiums/:id/approve|reject.
@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stadiums')
  stadiums(@Query() query: ListAdminStadiumsDto) {
    return this.adminService.listStadiums(query.status);
  }

  @Get('users')
  users() {
    return this.adminService.listUsers();
  }

  @Patch('users/:id/block')
  block(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.setBlocked(id, true);
  }

  @Patch('users/:id/unblock')
  unblock(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.setBlocked(id, false);
  }
}
