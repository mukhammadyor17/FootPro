import type { RejectStadiumRequest } from '@footpro/shared';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class RejectStadiumDto implements RejectStadiumRequest {
  @ApiProperty({ example: 'Укажите точный адрес: по этому адресу поля нет' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  reason: string;
}
