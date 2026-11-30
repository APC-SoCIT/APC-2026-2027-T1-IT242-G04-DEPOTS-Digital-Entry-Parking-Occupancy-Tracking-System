import { IsString, IsNotEmpty } from 'class-validator';

export class RejectDto {
  @IsString()
  @IsNotEmpty({ message: 'A rejection reason is required.' })
  reason: string;
}