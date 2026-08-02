import { Injectable } from '@nestjs/common';
import {
  HealthIndicator,
  HealthIndicatorResult,
  HealthCheckError,
} from '@nestjs/terminus';
import { MinioService } from '../../minio/minio.service';

@Injectable()
export class MinioHealthIndicator extends HealthIndicator {
  constructor(private minioService: MinioService) {
    super();
  }

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    try {
      const ok = await this.minioService.checkConnection();
      if (!ok) {
        throw new Error('MinIO bucket not accessible');
      }
      return this.getStatus(key, true, { message: 'MinIO connection OK' });
    } catch (error) {
      throw new HealthCheckError(
        'MinIO check failed',
        this.getStatus(key, false, {
          message: error instanceof Error ? error.message : 'Unknown error',
        }),
      );
    }
  }
}
