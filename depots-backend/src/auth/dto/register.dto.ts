import { IsNotEmpty, IsString, MinLength, IsIn, IsOptional, IsEmail } from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  full_name: string;

  @IsString()
  @IsNotEmpty()
  apc_id: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters' })
  password: string;

  @IsString()
  @IsIn(['student', 'faculty', 'staff', 'guard', 'bmo_user'], {
    message: 'Role must be one of: student, faculty, staff, guard, bmo_user',
  })
  user_type: string;
}
