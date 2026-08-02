import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { CronModule } from './cron/cron.module';
import { TaskModule } from './task/task.module';
import { QueueModule } from './queue/queue.module';
import { PrismaModule } from './prisma/prisma.module';
import { MailModule } from './mail/mail.module';
import { MinioModule } from './minio/minio.module';
import { ExcelModule } from './excel/excel.module';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { RoleModule } from './role/role.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get('REDIS_HOST', 'localhost'),
          port: config.get<number>('REDIS_PORT', 6379),
        },
      }),
      inject: [ConfigService],
    }),
    PrismaModule,
    AuthModule,
    HealthModule,
    RoleModule,
    CronModule,
    TaskModule,
    QueueModule,
    MailModule,
    MinioModule,
    ExcelModule,
  ],
})
export class AppModule {}
