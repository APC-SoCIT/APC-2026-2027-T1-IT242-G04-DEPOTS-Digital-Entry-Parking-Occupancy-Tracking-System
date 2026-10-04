import { IsOptional, IsString } from 'class-validator';

export class RejectVehicleDto {
  @IsString()
  @IsOptional()
  reason?: string;
}
