import { IsInt, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @IsInt()
  @IsNotEmpty()
  apc_id: number;

  @IsString()
  @IsNotEmpty()
  password: string;
}
