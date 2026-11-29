import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export const UNAVAILABLE_REASONS = ['maintenance', 'reserved_event', 'other'];

export class MarkUnavailableDto {
  @IsString()
  @IsIn(UNAVAILABLE_REASONS, { message: 'Please select a valid reason.' })
  reason: string;

  // Required when reason is "other" (also checked in the service)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}