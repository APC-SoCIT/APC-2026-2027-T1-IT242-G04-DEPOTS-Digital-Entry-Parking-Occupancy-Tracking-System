import { IsIn, IsString } from 'class-validator';

// BMO Admin is intentionally not assignable
export const ASSIGNABLE_ROLES = ['student', 'faculty', 'staff', 'guard', 'bmo_user'];

export class ChangeRoleDto {
  @IsString()
  @IsIn(ASSIGNABLE_ROLES, { message: 'Invalid role.' })
  role: string;
}