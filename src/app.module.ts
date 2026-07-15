import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { CronModule } from './cron/cron.module';
import { TaskModule } from './task/task.module';
import { QueueModule } from './queue/queue.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    BullModule.forRootAsync({
      useFactory: async () => ({
        connection: {
          host: 'localhost',
          port: 6379,
        },
      }),
    }),
    CronModule,
    TaskModule,
    QueueModule,
    PrismaModule,
  ],
})
export class AppModule {}
