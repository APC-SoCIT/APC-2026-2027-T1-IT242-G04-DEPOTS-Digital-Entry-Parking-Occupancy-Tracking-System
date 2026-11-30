import { IsOptional, IsString, MaxLength } from 'class-validator';

export class EditAccountDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  full_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  contact_number?: string;
}