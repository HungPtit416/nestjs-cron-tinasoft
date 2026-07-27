import { IsString, IsNotEmpty } from 'class-validator';
import { IsCronExpression } from '../../common/validators/is-cron.validator';

export class CreateTaskDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  @IsCronExpression()
  cronExpression: string;

  @IsString()
  @IsNotEmpty()
  message: string;
}
