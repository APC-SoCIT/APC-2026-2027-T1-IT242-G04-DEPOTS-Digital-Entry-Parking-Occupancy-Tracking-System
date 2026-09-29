import { IsInt, IsNotEmpty, IsString, MinLength, IsIn } from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  full_name: string;

  @IsInt()
  @IsNotEmpty()
  apc_id: number;

  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters' })
  password: string;

  @IsString()
  @IsIn(['bmo', 'head'], { message: 'Role must be either "bmo" or "head"' })
  role: string;
}
