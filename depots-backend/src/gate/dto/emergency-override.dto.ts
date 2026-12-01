import { IsIn, IsOptional, IsString } from 'class-validator';

export const OVERRIDE_REASONS = ['emergency', 'hardware_failure', 'vip_access'];

export class EmergencyOverrideDto {
  @IsString()
  @IsIn(['open', 'close'], { message: 'Action must be open or close.' })
  action: string;

  // Required when opening (also checked in the service)
  @IsOptional()
  @IsString()
  reason?: string;
}