import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { StadiumStatus } from '../../stadiums/entities/stadium-status.enum';

export class ListAdminStadiumsDto {
  @ApiProperty({ required: false, enum: StadiumStatus })
  @IsOptional()
  @IsEnum(StadiumStatus)
  status?: StadiumStatus;
}
