import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto';
import { QueueService } from '../queue/queue.service';
import { CronExpressionParser } from 'cron-parser';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TaskService {
  constructor(
    private readonly queueService: QueueService,
    private readonly prisma: PrismaService,
  ) {}

  async create(createTaskDto: CreateTaskDto) {
    let delayMs = 0;
    try {
      const interval = CronExpressionParser.parse(createTaskDto.cronExpression, { tz: 'Asia/Ho_Chi_Minh' });
      const nextRun = interval.next().toDate();
      delayMs = Math.max(0, nextRun.getTime() - Date.now());
    } catch (e) {
      throw new BadRequestException('Invalid cron expression');
    }

    // Save to DB
    const newTask = await this.prisma.task.create({
      data: {
        name: createTaskDto.name,
        cronExpression: createTaskDto.cronExpression,
        message: createTaskDto.message,
      },
    });

    // Đăng ký vào BullMQ với Delay
    await this.queueService.addTaskWithDelay(
      newTask.id,
      newTask.name,
      newTask.cronExpression,
      newTask.message,
      delayMs
    );

    return newTask;
  }

  async findAll() {
    return this.prisma.task.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async update(id: string, updateTaskDto: CreateTaskDto) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    let delayMs = 0;
    try {
      const interval = CronExpressionParser.parse(updateTaskDto.cronExpression, { tz: 'Asia/Ho_Chi_Minh' });
      const nextRun = interval.next().toDate();
      delayMs = Math.max(0, nextRun.getTime() - Date.now());
    } catch (e) {
      throw new BadRequestException('Invalid cron expression');
    }

    // Update in DB
    const updatedTask = await this.prisma.task.update({
      where: { id },
      data: {
        name: updateTaskDto.name,
        cronExpression: updateTaskDto.cronExpression,
        message: updateTaskDto.message,
      },
    });

    // Remove old job and add new job in BullMQ
    await this.queueService.removeTask(id);
    await this.queueService.addTaskWithDelay(
      updatedTask.id,
      updatedTask.name,
      updatedTask.cronExpression,
      updatedTask.message,
      delayMs
    );

    return updatedTask;
  }

  async remove(id: string) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }
    
    // Xóa khỏi DB
    await this.prisma.task.delete({ where: { id } });

    // Xóa khỏi BullMQ
    await this.queueService.removeTask(id);
    
    return { message: `Task ${id} has been removed` };
  }
}
