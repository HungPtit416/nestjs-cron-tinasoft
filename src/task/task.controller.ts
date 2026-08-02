import { Controller, Get, Post, Put, Body, Param, Delete, UseInterceptors, UploadedFile, Res } from '@nestjs/common';
import { TaskService } from './task.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { PermissionAction, PermissionResource } from '../common/constants/permissions';

@Controller('tasks')
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @RequirePermissions({ action: PermissionAction.CREATE, resource: PermissionResource.TASK })
  @Post()
  create(@Body() createTaskDto: CreateTaskDto) {
    return this.taskService.create(createTaskDto);
  }

  @RequirePermissions({ action: PermissionAction.VIEW, resource: PermissionResource.TASK })
  @Get()
  findAll() {
    return this.taskService.findAll();
  }

  @RequirePermissions({ action: PermissionAction.VIEW, resource: PermissionResource.TASK })
  @Get('export')
  async exportTasks(@Res() res: Response) {
    const buffer = await this.taskService.exportTasks();
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename=tasks.xlsx',
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  @RequirePermissions({ action: PermissionAction.CREATE, resource: PermissionResource.TASK })
  @Post('import')
  @UseInterceptors(FileInterceptor('file'))
  async importTasks(@UploadedFile() file: Express.Multer.File) {
    return this.taskService.importTasks(file.buffer);
  }

  @RequirePermissions({ action: PermissionAction.EDIT, resource: PermissionResource.TASK })
  @Put(':id')
  update(@Param('id') id: string, @Body() updateTaskDto: CreateTaskDto) {
    return this.taskService.update(id, updateTaskDto);
  }

  @RequirePermissions({ action: PermissionAction.DELETE, resource: PermissionResource.TASK })
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.taskService.remove(id);
  }
}
