import type { RejectStadiumRequest } from '@footpro/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../../shared/decorators/trim.decorator';

export class RejectStadiumDto implements RejectStadiumRequest {
  @ApiProperty({ example: 'Укажите точный адрес: по этому адресу поля нет' })
  @Trim()
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  reason: string;
}
