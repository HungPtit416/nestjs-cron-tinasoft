import { IsString, IsNotEmpty } from 'class-validator';

export class ValidateCronDto {
  @IsString()
  @IsNotEmpty()
  minute: string;

  @IsString()
  @IsNotEmpty()
  hour: string;

  @IsString()
  @IsNotEmpty()
  day: string;

  @IsString()
  @IsNotEmpty()
  month: string;

  @IsString()
  @IsNotEmpty()
  dayOfWeek: string;
}
