import { IsIn, IsString, MaxLength } from 'class-validator';

export const VISITOR_PURPOSES = ['Meeting', 'Delivery', 'Guest', 'Other'];

export class CreateVisitorDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsString()
  @MaxLength(20)
  plate_number: string;

  @IsString()
  @IsIn(VISITOR_PURPOSES, { message: 'Please select a valid purpose.' })
  purpose: string;

  @IsString()
  @MaxLength(64)
  temp_card_uid: string;
}