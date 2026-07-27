import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';

@Injectable()
export class ExcelService {
  async exportTasksToExcel(tasks: any[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Tasks');

    worksheet.columns = [
      { header: 'ID', key: 'id', width: 40 },
      { header: 'Tên Task', key: 'name', width: 30 },
      { header: 'Chu kỳ (Cron)', key: 'cronExpression', width: 20 },
      { header: 'Lời nhắn', key: 'message', width: 50 },
      { header: 'Ngày tạo', key: 'createdAt', width: 30 },
    ];

    worksheet.addRows(tasks);

    // Style headers
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    const buffer = await workbook.xlsx.writeBuffer();
    return buffer as any as Buffer;
  }

  async generateErrorFile(errors: { row: number; name?: string; cronExpression?: string; message?: string; errorReason: string }[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Import Errors');

    worksheet.columns = [
      { header: 'Dòng', key: 'row', width: 10 },
      { header: 'Tên Task', key: 'name', width: 30 },
      { header: 'Chu kỳ (Cron)', key: 'cronExpression', width: 20 },
      { header: 'Lời nhắn', key: 'message', width: 50 },
      { header: 'Lý do lỗi', key: 'errorReason', width: 60 },
    ];

    worksheet.addRows(errors);
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFF0000' } };

    const buffer = await workbook.xlsx.writeBuffer();
    return buffer as any as Buffer;
  }
}
