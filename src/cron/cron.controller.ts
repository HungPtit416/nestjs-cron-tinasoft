import { Controller, Post, Body } from '@nestjs/common';
import { CronService } from './cron.service';
import { ValidateCronDto } from './dto/validate-cron.dto';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { PermissionAction, PermissionResource } from '../common/constants/permissions';

@Controller('cron')
export class CronController {
  constructor(private readonly cronService: CronService) {}

  @RequirePermissions({ action: PermissionAction.VIEW, resource: PermissionResource.CRON })
  @Post('validate')
  validate(@Body() dto: ValidateCronDto) {
    return this.cronService.validateAndGetNextRun(dto);
  }
}
