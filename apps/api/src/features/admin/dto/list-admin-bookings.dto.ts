import type { AdminBookingsQuery } from '@footpro/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { ListBookingsDto } from '../../bookings/dto/list-bookings.dto';

export class ListAdminBookingsDto
  extends ListBookingsDto
  implements AdminBookingsQuery
{
  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  stadiumId?: string;
}
