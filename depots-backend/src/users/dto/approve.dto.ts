import { IsString, IsNotEmpty, IsIn } from 'class-validator';

export class ApproveDto {
  @IsString()
  @IsNotEmpty()
  @IsIn(['student', 'faculty', 'staff', 'guard', 'bmo_user'])
  role: string;
}