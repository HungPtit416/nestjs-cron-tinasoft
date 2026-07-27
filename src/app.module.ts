import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { CronModule } from './cron/cron.module';
import { TaskModule } from './task/task.module';
import { QueueModule } from './queue/queue.module';
import { PrismaModule } from './prisma/prisma.module';
import { MailModule } from './mail/mail.module';
import { MinioModule } from './minio/minio.module';
import { ExcelModule } from './excel/excel.module';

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
    MailModule,
    MinioModule,
    ExcelModule,
  ],
})
export class AppModule {}
