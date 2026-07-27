import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { QueueService } from './queue.service';
import { CronExpressionParser } from 'cron-parser';
import { MailService } from '../mail/mail.service';

@Processor('scheduled-tasks')
export class TaskProcessor extends WorkerHost {
  constructor(
    private readonly queueService: QueueService,
    private readonly mailService: MailService,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    console.log(`[TaskProcessor] Thực thi Job "${job.name}" với ID: ${job.data.id}`);
    
    // Gửi email thay vì chỉ console.log
    await this.mailService.sendTaskNotification(job.data.name, job.data.message);
    
    console.log('----------------------------------------------------');

    try {
      // Calculate next run
      const interval = CronExpressionParser.parse(job.data.cronExpression, { tz: 'Asia/Ho_Chi_Minh' });
      const nextRun = interval.next().toDate();
      const delayMs = Math.max(0, nextRun.getTime() - Date.now());
      
      // Enqueue again
      await this.queueService.addTaskWithDelay(
        job.data.id,
        job.data.name,
        job.data.cronExpression,
        job.data.message,
        delayMs
      );
    } catch (e) {
      console.error('Lỗi khi tính toán thời gian chạy tiếp theo cho job:', e);
    }
  }
}
