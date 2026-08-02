import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Minio from 'minio';
import { randomUUID } from 'crypto';

@Injectable()
export class MinioService implements OnModuleInit {
  private minioClient: Minio.Client;
  private readonly bucketName: string;

  constructor(private config: ConfigService) {
    this.bucketName = this.config.get('MINIO_BUCKET', 'tasks-bucket');
    this.minioClient = new Minio.Client({
      endPoint: this.config.get('MINIO_ENDPOINT', 'localhost'),
      port: this.config.get<number>('MINIO_PORT', 9000),
      useSSL: false,
      accessKey: this.config.get('MINIO_ACCESS_KEY', 'minioadmin'),
      secretKey: this.config.get('MINIO_SECRET_KEY', 'minioadmin'),
    });
  }

  async onModuleInit() {
    try {
      const exists = await this.minioClient.bucketExists(this.bucketName);
      if (!exists) {
        await this.minioClient.makeBucket(this.bucketName, 'us-east-1');
        console.log(`[MinioService] Created bucket: ${this.bucketName}`);
      }
    } catch {
      console.warn(
        `[MinioService] Không thể kết nối MinIO. Health check sẽ báo lỗi cho đến khi MinIO sẵn sàng.`,
      );
    }
  }

  async checkConnection(): Promise<boolean> {
    return this.minioClient.bucketExists(this.bucketName);
  }

  async uploadFile(
    fileBuffer: Buffer,
    fileName: string,
    contentType: string = 'application/octet-stream',
  ): Promise<string> {
    const uniqueFileName = `${randomUUID()}-${fileName}`;
    await this.minioClient.putObject(
      this.bucketName,
      uniqueFileName,
      fileBuffer,
      fileBuffer.length,
      { 'Content-Type': contentType },
    );

    return this.minioClient.presignedGetObject(
      this.bucketName,
      uniqueFileName,
      24 * 60 * 60 * 7,
    );
  }
}
