import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto';
import { QueueService } from '../queue/queue.service';
import { CronExpressionParser } from 'cron-parser';
import * as crypto from 'crypto';

export interface ScheduledTask {
  id: string;
  name: string;
  cronExpression: string;
  message: string;
}

@Injectable()
export class TaskService {
  private tasks: ScheduledTask[] = [];

  constructor(private readonly queueService: QueueService) {}

  async create(createTaskDto: CreateTaskDto) {
    let delayMs = 0;
    try {
      const interval = CronExpressionParser.parse(createTaskDto.cronExpression, { tz: 'Asia/Ho_Chi_Minh' });
      const nextRun = interval.next().toDate();
      delayMs = Math.max(0, nextRun.getTime() - Date.now());
    } catch (e) {
      throw new BadRequestException('Invalid cron expression');
    }

    const id = crypto.randomUUID();
    
    // Đăng ký vào BullMQ với Delay
    await this.queueService.addTaskWithDelay(
      id,
      createTaskDto.name,
      createTaskDto.cronExpression,
      createTaskDto.message,
      delayMs
    );

    const newTask: ScheduledTask = {
      id,
      name: createTaskDto.name,
      cronExpression: createTaskDto.cronExpression,
      message: createTaskDto.message,
    };

    this.tasks.push(newTask);
    return newTask;
  }

  findAll() {
    return this.tasks;
  }

  async remove(id: string) {
    const index = this.tasks.findIndex(t => t.id === id);
    if (index === -1) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }
    
    // Xóa khỏi BullMQ
    await this.queueService.removeTask(id);

    // Xóa khỏi In-memory
    this.tasks.splice(index, 1);
    
    return { message: `Task ${id} has been removed` };
  }
}
