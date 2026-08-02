import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { PermissionAction, PermissionResource } from '../common/constants/permissions';

@Controller('roles')
export class RoleController {
  constructor(private prisma: PrismaService) {}

  @RequirePermissions({ action: PermissionAction.VIEW, resource: PermissionResource.TASK })
  @Get()
  findAll() {
    return this.prisma.role.findMany({
      include: {
        permissions: {
          select: { action: true, resource: true },
        },
        _count: { select: { users: true } },
      },
      orderBy: { name: 'asc' },
    });
  }
}
