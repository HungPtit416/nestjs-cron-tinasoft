import { Injectable } from '@nestjs/common';
import { ValidateCronDto } from './dto/validate-cron.dto';
import { CronExpressionParser } from 'cron-parser';

@Injectable()
export class CronService {
  validateAndGetNextRun(dto: ValidateCronDto) {
    const expression = `${dto.minute} ${dto.hour} ${dto.day} ${dto.month} ${dto.dayOfWeek}`;
    try {
      const interval = CronExpressionParser.parse(expression, { tz: 'Asia/Ho_Chi_Minh' });
      const nextRun = interval.next().toDate();
      return {
        valid: true,
        expression,
        nextRun: nextRun.toISOString(),
      };
    } catch (error) {
      return {
        valid: false,
        error: 'Invalid cron expression',
      };
    }
  }
}
