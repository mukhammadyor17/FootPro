import type { AdminCreateStadiumRequest } from '@footpro/shared';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, IsUUID, ValidateNested } from 'class-validator';
import { CreateStadiumDto } from '../../stadiums/dto/create-stadium.dto';
import { AdminUserDto } from './admin-user.dto';

export class AdminCreateStadiumDto
  extends CreateStadiumDto
  implements AdminCreateStadiumRequest
{
  @ApiProperty({ required: false, description: 'Менеджер без стадиона' })
  @IsOptional()
  @IsUUID()
  managerId?: string;

  @ApiProperty({ required: false, type: AdminUserDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => AdminUserDto)
  newManager?: AdminUserDto;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  applicationId?: string;
}
