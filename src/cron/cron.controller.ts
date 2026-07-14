import { Controller, Post, Body } from '@nestjs/common';
import { CronService } from './cron.service';
import { ValidateCronDto } from './dto/validate-cron.dto';

@Controller('cron')
export class CronController {
  constructor(private readonly cronService: CronService) {}

  @Post('validate')
  validate(@Body() dto: ValidateCronDto) {
    return this.cronService.validateAndGetNextRun(dto);
  }
}
