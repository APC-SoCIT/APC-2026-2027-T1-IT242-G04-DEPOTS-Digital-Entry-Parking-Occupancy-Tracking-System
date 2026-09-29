import { IsOptional, IsString } from 'class-validator';

export class RejectDto {
  @IsString()
  @IsOptional()
  reason?: string;
}
