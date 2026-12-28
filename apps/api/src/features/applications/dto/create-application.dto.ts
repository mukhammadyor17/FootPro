import type { CreateApplicationRequest } from '@footpro/shared';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';
import { Trim } from '../../../shared/decorators/trim.decorator';
import { StadiumDistrict } from '../../stadiums/entities/stadium-district.enum';

export class CreateApplicationDto implements CreateApplicationRequest {
  @ApiProperty({ example: 'Ержан' })
  @Trim()
  @IsString()
  @Length(2, 100)
  contactName: string;

  @ApiProperty({ example: '+77011234567' })
  @Matches(/^\+7\d{10}$/, {
    message: 'phone must be in the format +7XXXXXXXXXX',
  })
  phone: string;

  @ApiProperty({ example: 'Арена Шымкент' })
  @Trim()
  @IsString()
  @Length(2, 200)
  stadiumName: string;

  @ApiProperty({ enum: StadiumDistrict, required: false })
  @IsOptional()
  @IsEnum(StadiumDistrict)
  district?: StadiumDistrict | null;

  @ApiProperty({ required: false })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  comment?: string | null;
}
