import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class QueueService {
  constructor(@InjectQueue('scheduled-tasks') private readonly taskQueue: Queue) {}

  async addTaskWithDelay(id: string, name: string, cronExpression: string, message: string, delayMs: number) {
    const job = await this.taskQueue.add(
      'demo-task',
      { id, name, cronExpression, message },
      {
        delay: delayMs,
      },
    );
    return job;
  }

  async removeTask(id: string) {
    // Delete delayed jobs that match the given ID
    const delayedJobs = await this.taskQueue.getDelayed();
    for (const job of delayedJobs) {
      if (job.data && job.data.id === id) {
        await job.remove();
      }
    }
    // Also check waiting jobs just in case
    const waitingJobs = await this.taskQueue.getWaiting();
    for (const job of waitingJobs) {
      if (job.data && job.data.id === id) {
        await job.remove();
      }
    }
  }
}
