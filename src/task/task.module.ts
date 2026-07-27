import { Module } from '@nestjs/common';
import { TaskController } from './task.controller';
import { TaskService } from './task.service';
import { QueueModule } from '../queue/queue.module';
import { MinioModule } from '../minio/minio.module';
import { ExcelModule } from '../excel/excel.module';

@Module({
  imports: [QueueModule, MinioModule, ExcelModule],
  controllers: [TaskController],
  providers: [TaskService],
})
export class TaskModule {}
