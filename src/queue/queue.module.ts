import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QueueService } from './queue.service';
import { TaskProcessor } from './task.processor';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'scheduled-tasks',
    }),
  ],
  providers: [QueueService, TaskProcessor],
  exports: [QueueService],
})
export class QueueModule {}
