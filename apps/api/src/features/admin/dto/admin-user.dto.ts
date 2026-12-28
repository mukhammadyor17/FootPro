import type { AdminUserInput } from '@footpro/shared';
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsEmail, IsString, Length } from 'class-validator';
import { Trim } from '../../../shared/decorators/trim.decorator';

export class AdminUserDto implements AdminUserInput {
  @ApiProperty({ example: 'manager@stadium.kz' })
  @Trim()
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'arena_manager' })
  @Trim()
  @IsString()
  @Length(3, 50)
  username: string;
}

export class UpdateAdminUserDto extends PartialType(AdminUserDto) {}
