import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QueueService } from './queue.service';
import { TaskProcessor } from './task.processor';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'scheduled-tasks',
    }),
    MailModule,
  ],
  providers: [QueueService, TaskProcessor],
  exports: [QueueService],
})
export class QueueModule {}
