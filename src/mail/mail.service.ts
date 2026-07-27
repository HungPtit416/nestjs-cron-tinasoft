import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class MailService {
  constructor(private mailerService: MailerService) {}

  async sendTaskNotification(taskName: string, message: string) {
    if (process.env.SMTP_USER === 'YOUR_EMAIL@gmail.com' || !process.env.SMTP_USER) {
      console.log(`[MailService] Bỏ qua gửi mail vì chưa cấu hình SMTP_USER. Thông báo: ${taskName} - ${message}`);
      return;
    }
    
    try {
      await this.mailerService.sendMail({
        to: 'hnguyentuan63@gmail.com',
        subject: `[Task Scheduler] Thông báo: ${taskName}`,
        text: message,
        html: `<p><b>Task:</b> ${taskName}</p><p><b>Message:</b> ${message}</p>`,
      });
      console.log(`[MailService] Đã gửi email thông báo task ${taskName}`);
    } catch (error) {
      console.error(`[MailService] Lỗi khi gửi email:`, error);
    }
  }
}
