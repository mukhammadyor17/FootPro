import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class CreateStadiumDto {
  @ApiProperty({ example: 'Pakhtakor Arena' })
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty({ example: 'Tashkent, Navoi st. 1' })
  @IsString()
  @MinLength(2)
  address: string;
}
