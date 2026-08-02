import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  PERMISSIONS_KEY,
  RequiredPermission,
} from '../../common/decorators/permissions.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<RequiredPermission[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!required || required.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user?.permissions) {
      throw new ForbiddenException('Không có quyền truy cập');
    }

    const hasAll = required.every((req) =>
      user.permissions.some(
        (p: { action: string; resource: string }) =>
          p.action === req.action && p.resource === req.resource,
      ),
    );

    if (!hasAll) {
      throw new ForbiddenException(
        `Thiếu quyền: ${required.map((r) => `${r.resource}:${r.action}`).join(', ')}`,
      );
    }

    return true;
  }
}
