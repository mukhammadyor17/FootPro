import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { StadiumDistrict } from '../../stadiums/entities/stadium-district.enum';

export class ListStadiumsDto {
  @ApiProperty({ enum: StadiumDistrict, required: false })
  @IsOptional()
  @IsEnum(StadiumDistrict)
  district?: StadiumDistrict;
}
