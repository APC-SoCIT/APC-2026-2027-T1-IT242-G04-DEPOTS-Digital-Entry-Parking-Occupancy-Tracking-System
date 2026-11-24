import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export const DEACTIVATION_REASONS = [
  'transferred_school',
  'inactive_user',
  'left_institution',
  'resigned',
  'other',
];

export class DeactivateDto {
  @IsString()
  @IsIn(DEACTIVATION_REASONS, { message: 'Please select a valid reason.' })
  reason: string;

  // Required when reason is "other" (checked in the service)
  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}