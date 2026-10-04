import { IsNotEmpty, IsString, IsIn, IsOptional } from 'class-validator';

export class RegisterVehicleDto {
  @IsString()
  @IsNotEmpty()
  plate_number: string;

  @IsString()
  @IsIn(['car', 'motorcycle', 'bike'], {
    message: 'Vehicle type must be: car, motorcycle, or bike',
  })
  vehicle_type: string;

  @IsString()
  @IsOptional()
  or_cr_number?: string;

  @IsString()
  @IsOptional()
  school_year?: string;
}
