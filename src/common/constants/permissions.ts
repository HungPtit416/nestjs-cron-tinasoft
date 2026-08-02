export enum PermissionAction {
  VIEW = 'VIEW',
  CREATE = 'CREATE',
  EDIT = 'EDIT',
  DELETE = 'DELETE',
}

export enum PermissionResource {
  TASK = 'TASK',
  CRON = 'CRON',
}

export const ALL_ACTIONS = Object.values(PermissionAction);
export const ALL_RESOURCES = Object.values(PermissionResource);

export const DEFAULT_ROLES = {
  ADMIN: {
    name: 'admin',
    description: 'Toàn quyền: view, create, edit, delete',
    permissions: ALL_RESOURCES.flatMap((resource) =>
      ALL_ACTIONS.map((action) => ({ action, resource })),
    ),
  },
  EDITOR: {
    name: 'editor',
    description: 'Xem, tạo và sửa — không được xóa',
    permissions: ALL_RESOURCES.flatMap((resource) =>
      [PermissionAction.VIEW, PermissionAction.CREATE, PermissionAction.EDIT].map(
        (action) => ({ action, resource }),
      ),
    ),
  },
  VIEWER: {
    name: 'viewer',
    description: 'Chỉ được xem',
    permissions: ALL_RESOURCES.map((resource) => ({
      action: PermissionAction.VIEW,
      resource,
    })),
  },
} as const;
