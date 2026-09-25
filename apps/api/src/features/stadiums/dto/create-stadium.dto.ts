import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { StadiumDistrict } from '../entities/stadium-district.enum';

export class CreateStadiumDto {
  @ApiProperty({ example: 'Арена Шымкент' })
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty({ example: 'пр. Тауке хана, 45' })
  @IsString()
  @MinLength(2)
  address: string;

  @ApiProperty({ enum: StadiumDistrict, required: false })
  @IsOptional()
  @IsEnum(StadiumDistrict)
  district?: StadiumDistrict;

  @ApiProperty({
    required: false,
    example: 'Крытый манеж, раздевалки, парковка',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiProperty({
    required: false,
    example: '77011234567',
    description: 'Казахстанский номер, только цифры: 7XXXXXXXXXX',
  })
  @IsOptional()
  @Matches(/^7\d{10}$/, { message: 'phone must be in the format 7XXXXXXXXXX' })
  phone?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  photoUrl?: string;
}
