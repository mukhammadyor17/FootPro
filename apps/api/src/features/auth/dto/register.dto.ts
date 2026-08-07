import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ minLength: 8, example: 'secret123' })
  @MinLength(8)
  password: string;

  @ApiProperty({ minLength: 3, example: 'username' })
  @MinLength(3)
  username: string;
}
