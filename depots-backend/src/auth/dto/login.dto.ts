import { IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  apc_id: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}
