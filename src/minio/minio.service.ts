import { Injectable, OnModuleInit } from '@nestjs/common';
import * as Minio from 'minio';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class MinioService implements OnModuleInit {
  private minioClient: Minio.Client;
  private readonly bucketName = 'tasks-bucket';

  constructor() {
    this.minioClient = new Minio.Client({
      endPoint: 'localhost',
      port: 9000,
      useSSL: false,
      accessKey: 'minioadmin',
      secretKey: 'minioadmin',
    });
  }

  async onModuleInit() {
    try {
      const exists = await this.minioClient.bucketExists(this.bucketName);
      if (!exists) {
        await this.minioClient.makeBucket(this.bucketName, 'us-east-1');
        console.log(`[MinioService] Created bucket: ${this.bucketName}`);
      }
    } catch (error) {
      console.warn(`[MinioService] Cảnh báo: Không thể kết nối tới MinIO Server ở cổng 9000. Vui lòng đảm bảo MinIO đang chạy!`);
    }
  }

  async uploadFile(fileBuffer: Buffer, fileName: string, contentType: string = 'application/octet-stream'): Promise<string> {
    const uniqueFileName = `${uuidv4()}-${fileName}`;
    await this.minioClient.putObject(this.bucketName, uniqueFileName, fileBuffer, fileBuffer.length, {
      'Content-Type': contentType,
    });
    
    // Return a presigned URL valid for 7 days
    const url = await this.minioClient.presignedGetObject(this.bucketName, uniqueFileName, 24 * 60 * 60 * 7);
    return url;
  }
}
