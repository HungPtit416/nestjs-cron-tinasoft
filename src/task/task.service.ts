import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto';
import { QueueService } from '../queue/queue.service';
import { CronExpressionParser } from 'cron-parser';
import { PrismaService } from '../prisma/prisma.service';
import { ExcelService } from '../excel/excel.service';
import { MinioService } from '../minio/minio.service';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import * as ExcelJS from 'exceljs';

@Injectable()
export class TaskService {
  constructor(
    private readonly queueService: QueueService,
    private readonly prisma: PrismaService,
    private readonly excelService: ExcelService,
    private readonly minioService: MinioService,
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

  async exportTasks() {
    const tasks = await this.prisma.task.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return this.excelService.exportTasksToExcel(tasks);
  }

  async importTasks(buffer: any) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const worksheet = workbook.worksheets[0];

    const errors: any[] = [];
    let successCount = 0;

    // Bỏ qua dòng tiêu đề (dòng 1)
    for (let i = 2; i <= worksheet.rowCount; i++) {
      const row = worksheet.getRow(i);
      const name = row.getCell(1).text;
      const cronExpression = row.getCell(2).text;
      const message = row.getCell(3).text;

      // Nếu rỗng tất cả thì bỏ qua
      if (!name && !cronExpression && !message) continue;

      const dto = plainToInstance(CreateTaskDto, { name, cronExpression, message });
      const validationErrors = await validate(dto);

      if (validationErrors.length > 0) {
        errors.push({
          row: i,
          name,
          cronExpression,
          message,
          errorReason: Object.values(validationErrors[0].constraints || {}).join(', '),
        });
        continue;
      }

      // Logic tính toán Cron an toàn
      let delayMs = 0;
      try {
        const interval = CronExpressionParser.parse(cronExpression, { tz: 'Asia/Ho_Chi_Minh' });
        const nextRun = interval.next().toDate();
        delayMs = Math.max(0, nextRun.getTime() - Date.now());
      } catch (e) {
        errors.push({
          row: i,
          name,
          cronExpression,
          message,
          errorReason: 'Chuỗi Cron không hợp lệ khi tính toán delay',
        });
        continue;
      }

      // Thành công, thêm vào DB và Queue
      try {
        const newTask = await this.prisma.task.create({
          data: { name, cronExpression, message },
        });

        await this.queueService.addTaskWithDelay(
          newTask.id,
          newTask.name,
          newTask.cronExpression,
          newTask.message,
          delayMs
        );
        successCount++;
      } catch (dbError) {
        errors.push({
          row: i,
          name,
          cronExpression,
          message,
          errorReason: 'Lỗi khi lưu vào Database',
        });
      }
    }

    // Nếu có lỗi, tạo file lỗi và đẩy lên MinIO
    if (errors.length > 0) {
      const errorFileBuffer = await this.excelService.generateErrorFile(errors);
      const errorFileUrl = await this.minioService.uploadFile(errorFileBuffer, 'import-errors.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      
      return {
        message: `Import hoàn tất. Thành công: ${successCount} dòng. Thất bại: ${errors.length} dòng.`,
        errorFileUrl,
      };
    }

    return {
      message: `Import thành công tất cả ${successCount} dòng.`,
    };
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
