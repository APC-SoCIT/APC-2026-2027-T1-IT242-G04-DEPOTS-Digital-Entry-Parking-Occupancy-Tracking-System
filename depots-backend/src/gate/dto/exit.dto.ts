import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ExitDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  identifier: string;
}